namespace Resono.Application.DTOs;

/// <summary>Contract shape for <c>GET /tracks/{videoId}</c>: <c>TrackRef &amp; { description, related }</c>.</summary>
public sealed record TrackDetailsDto
{
    public string VideoId { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public int DurationSec { get; init; }
    public string ThumbnailUrl { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public IReadOnlyList<TrackRefDto> Related { get; init; } = Array.Empty<TrackRefDto>();
}
