namespace Resono.Application.DTOs;

/// <summary>Contract shape <c>SearchResult = TrackRef &amp; { isMusic, viewCount }</c>.</summary>
public sealed record SearchResultDto
{
    public string VideoId { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public int DurationSec { get; init; }
    public string ThumbnailUrl { get; init; } = string.Empty;
    public bool IsMusic { get; init; }
    public long? ViewCount { get; init; }
}

public sealed record SearchResponseDto(IReadOnlyList<SearchResultDto> Results);
