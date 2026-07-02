using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;

namespace Resono.Application.Features.Search;

public interface ISearchService
{
    Task<SearchResponseDto> SearchAsync(string? query, string? filter, CancellationToken ct = default);
}

public sealed class SearchService : ISearchService
{
    public const int MaxRawResults = 30;

    private readonly IYoutubeService _youtube;

    public SearchService(IYoutubeService youtube)
    {
        _youtube = youtube;
    }

    public async Task<SearchResponseDto> SearchAsync(string? query, string? filter, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            throw new ValidationException("q", "A search query is required.");

        var effectiveFilter = string.IsNullOrWhiteSpace(filter) ? "songs" : filter.Trim().ToLowerInvariant();
        if (effectiveFilter is not ("songs" or "videos" or "all"))
            throw new ValidationException("filter", "Filter must be one of: songs, videos, all.");

        var raw = await _youtube.SearchVideosAsync(query.Trim(), MaxRawResults, ct);
        var ranked = MusicRanking.Rank(raw, v => (v.Title, v.Author, v.DurationSec));

        IEnumerable<SearchResultDto> results = ranked.Select(v => new SearchResultDto
        {
            VideoId = v.VideoId,
            Title = v.Title,
            Author = v.Author,
            DurationSec = v.DurationSec,
            ThumbnailUrl = v.ThumbnailUrl,
            IsMusic = MusicRanking.IsMusic(v.Title, v.Author, v.DurationSec),
            ViewCount = v.ViewCount
        });

        if (effectiveFilter == "songs")
        {
            results = results.Where(r => r.IsMusic);
        }

        return new SearchResponseDto(results.ToList());
    }
}
