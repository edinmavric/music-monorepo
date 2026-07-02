using Resono.Domain.Enums;

namespace Resono.Application.Abstractions;

/// <summary>Raw YouTube video info as returned by the extractor (pre-ranking).</summary>
public sealed record YoutubeVideo(
    string VideoId,
    string Title,
    string Author,
    int DurationSec,
    string ThumbnailUrl,
    long? ViewCount);

/// <summary>Video metadata plus music-ranked related tracks.</summary>
public sealed record YoutubeTrackDetails(
    string VideoId,
    string Title,
    string Author,
    int DurationSec,
    string ThumbnailUrl,
    string Description,
    IReadOnlyList<YoutubeVideo> Related);

/// <summary>A resolved, directly fetchable audio-only stream.</summary>
public sealed record ResolvedAudioStream(string Url, string ContentType, long? SizeBytes);

public interface IYoutubeService
{
    /// <summary>Raw (unranked) video search results, capped at <paramref name="maxResults"/>.</summary>
    Task<IReadOnlyList<YoutubeVideo>> SearchVideosAsync(string query, int maxResults, CancellationToken ct = default);

    /// <summary>Video metadata + up to 15 music-ranked related tracks (source video excluded).</summary>
    Task<YoutubeTrackDetails> GetTrackDetailsAsync(string videoId, CancellationToken ct = default);

    /// <summary>
    /// Resolves an audio-only stream for the requested quality. Results are cached per
    /// (videoId, quality) for ~30 minutes; pass <paramref name="forceRefresh"/> to bypass the cache.
    /// </summary>
    Task<ResolvedAudioStream> ResolveAudioStreamAsync(string videoId, AudioQuality quality, bool forceRefresh = false, CancellationToken ct = default);
}
