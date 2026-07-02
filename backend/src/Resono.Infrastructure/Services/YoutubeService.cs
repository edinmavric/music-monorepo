using System.Text.RegularExpressions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.Features.Search;
using Resono.Domain.Enums;
using YoutubeExplode;
using YoutubeExplode.Common;
using YoutubeExplode.Exceptions;
using YoutubeExplode.Videos.Streams;
using VideoUnavailableAppException = Resono.Application.Common.Exceptions.VideoUnavailableException;

namespace Resono.Infrastructure.Services;

/// <summary>
/// YoutubeExplode-backed implementation of <see cref="IYoutubeService"/>:
/// search, metadata + related tracks, and audio-only stream resolution (cached).
/// </summary>
public class YoutubeService : IYoutubeService
{
    public const int RelatedTrackCount = 15;
    private static readonly TimeSpan StreamCacheTtl = TimeSpan.FromMinutes(30);
    private const long MediumBitrateBps = 128_000;

    private static readonly Regex ParentheticalOrBracketed = new(@"[\(\[\{].*?[\)\]\}]", RegexOptions.Compiled);
    private static readonly Regex TopicSuffix = new(@"\s*-\s*Topic\s*$", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    private readonly YoutubeClient _youtube;
    private readonly IMemoryCache _cache;
    private readonly ILogger<YoutubeService> _logger;

    public YoutubeService(YoutubeClient youtube, IMemoryCache cache, ILogger<YoutubeService> logger)
    {
        _youtube = youtube;
        _cache = cache;
        _logger = logger;
    }

    public async Task<IReadOnlyList<YoutubeVideo>> SearchVideosAsync(string query, int maxResults, CancellationToken ct = default)
    {
        try
        {
            var results = await _youtube.Search.GetVideosAsync(query, ct).CollectAsync(maxResults);
            return results.Select(v => new YoutubeVideo(
                v.Id.Value,
                v.Title,
                v.Author.ChannelTitle,
                (int)(v.Duration?.TotalSeconds ?? 0),
                PickThumbnail(v.Thumbnails, v.Id.Value),
                ViewCount: null)).ToList();
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw MapException("search", ex);
        }
    }

    public async Task<YoutubeTrackDetails> GetTrackDetailsAsync(string videoId, CancellationToken ct = default)
    {
        YoutubeExplode.Videos.Video video;
        try
        {
            video = await _youtube.Videos.GetAsync(videoId, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw MapException(videoId, ex);
        }

        var author = video.Author.ChannelTitle;
        var related = await FindRelatedTracksAsync(videoId, video.Title, author, ct);

        return new YoutubeTrackDetails(
            video.Id.Value,
            video.Title,
            author,
            (int)(video.Duration?.TotalSeconds ?? 0),
            PickThumbnail(video.Thumbnails, video.Id.Value),
            video.Description,
            related);
    }

    public async Task<ResolvedAudioStream> ResolveAudioStreamAsync(
        string videoId, AudioQuality quality, bool forceRefresh = false, CancellationToken ct = default)
    {
        var cacheKey = $"stream:{videoId}:{quality}";
        if (!forceRefresh && _cache.TryGetValue<ResolvedAudioStream>(cacheKey, out var cached) && cached is not null)
        {
            return cached;
        }

        var resolved = await ResolveAudioStreamCoreAsync(videoId, quality, ct);
        _cache.Set(cacheKey, resolved, StreamCacheTtl);
        return resolved;
    }

    private async Task<ResolvedAudioStream> ResolveAudioStreamCoreAsync(string videoId, AudioQuality quality, CancellationToken ct)
    {
        StreamManifest manifest;
        try
        {
            manifest = await _youtube.Videos.Streams.GetManifestAsync(videoId, ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException and not YoutubeExplode.Exceptions.VideoUnavailableException and not VideoUnplayableException)
        {
            // Retry once on transient extraction failures.
            _logger.LogWarning(ex, "Stream manifest extraction failed for {VideoId}, retrying once", videoId);
            try
            {
                manifest = await _youtube.Videos.Streams.GetManifestAsync(videoId, ct);
            }
            catch (Exception retryEx) when (retryEx is not OperationCanceledException)
            {
                throw MapException(videoId, retryEx);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            throw MapException(videoId, ex);
        }

        var audioStreams = manifest
            .GetAudioOnlyStreams()
            .OrderBy(s => s.Bitrate.BitsPerSecond)
            .ToList();

        if (audioStreams.Count == 0)
        {
            throw new ExtractionFailedException($"No audio-only streams found for video '{videoId}'.");
        }

        var selected = quality switch
        {
            AudioQuality.Low => audioStreams[0],
            AudioQuality.High => audioStreams[^1],
            _ => audioStreams.OrderBy(s => Math.Abs(s.Bitrate.BitsPerSecond - MediumBitrateBps)).First()
        };

        return new ResolvedAudioStream(selected.Url, ToContentType(selected.Container.Name), selected.Size.Bytes);
    }

    /// <summary>
    /// YoutubeExplode exposes no "related videos" API, so related tracks are approximated with
    /// music-filtered searches: "{author} {first words of title}" plus a similar-artist query.
    /// </summary>
    private async Task<IReadOnlyList<YoutubeVideo>> FindRelatedTracksAsync(
        string sourceVideoId, string title, string author, CancellationToken ct)
    {
        var cleanAuthor = CleanAuthor(author);
        var titleWords = CleanTitle(title, cleanAuthor);

        var queries = new List<string>();
        if (!string.IsNullOrWhiteSpace(cleanAuthor) && !string.IsNullOrWhiteSpace(titleWords))
            queries.Add($"{cleanAuthor} {titleWords}");
        if (!string.IsNullOrWhiteSpace(cleanAuthor))
            queries.Add($"{cleanAuthor} songs");
        if (queries.Count == 0)
            queries.Add(titleWords.Length > 0 ? titleWords : title);

        var merged = new List<YoutubeVideo>();
        var seen = new HashSet<string> { sourceVideoId };

        foreach (var query in queries)
        {
            IReadOnlyList<YoutubeVideo> results;
            try
            {
                results = await SearchVideosAsync(query, 20, ct);
            }
            catch (AppException ex)
            {
                // Related tracks are best-effort — a failed suggestion query should not fail the endpoint.
                _logger.LogWarning("Related-track query '{Query}' failed: {Message}", query, ex.Message);
                continue;
            }

            foreach (var video in results)
            {
                if (seen.Add(video.VideoId))
                {
                    merged.Add(video);
                }
            }
        }

        return MusicRanking
            .Rank(merged, v => (v.Title, v.Author, v.DurationSec))
            .Where(v => MusicRanking.IsMusic(v.Title, v.Author, v.DurationSec))
            .Take(RelatedTrackCount)
            .ToList();
    }

    private static string CleanAuthor(string author)
    {
        var cleaned = TopicSuffix.Replace(author, string.Empty);
        cleaned = cleaned.Replace("VEVO", string.Empty, StringComparison.OrdinalIgnoreCase);
        return cleaned.Trim();
    }

    /// <summary>Strips parentheticals ("(Official Video)" etc.) and a leading "Artist -" prefix, then keeps the first few words.</summary>
    private static string CleanTitle(string title, string author)
    {
        var cleaned = ParentheticalOrBracketed.Replace(title, " ");
        if (!string.IsNullOrWhiteSpace(author) && cleaned.StartsWith(author, StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned[author.Length..].TrimStart(' ', '-', '–', '—', ':');
        }

        var words = cleaned.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return string.Join(' ', words.Take(4));
    }

    private static string PickThumbnail(IReadOnlyList<Thumbnail> thumbnails, string videoId)
    {
        var best = thumbnails.Count > 0
            ? thumbnails.OrderByDescending(t => t.Resolution.Area).First().Url
            : null;
        return best ?? $"https://i.ytimg.com/vi/{videoId}/hqdefault.jpg";
    }

    private static string ToContentType(string containerName) => containerName.ToLowerInvariant() switch
    {
        "mp4" or "m4a" => "audio/mp4",
        "webm" => "audio/webm",
        "mp3" => "audio/mpeg",
        var other => $"audio/{other}"
    };

    private static AppException MapException(string videoId, Exception ex) => ex switch
    {
        YoutubeExplode.Exceptions.VideoUnavailableException => new VideoUnavailableAppException(videoId),
        VideoUnplayableException => new VideoUnavailableAppException(videoId),
        YoutubeExplodeException ye => new ExtractionFailedException($"YouTube extraction failed: {ye.Message}", ye),
        HttpRequestException hre => new ExtractionFailedException($"YouTube request failed: {hre.Message}", hre),
        _ => new ExtractionFailedException($"Unexpected extraction failure: {ex.Message}", ex)
    };
}
