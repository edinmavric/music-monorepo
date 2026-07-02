using System.Text.Json.Serialization;

namespace Resono.Application.DTOs;

/// <summary>Contract shape <c>TrackRef</c>. Also used as request body when adding tracks/favorites.</summary>
public sealed record TrackRefDto
{
    public string VideoId { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public int DurationSec { get; init; }
    public string ThumbnailUrl { get; init; } = string.Empty;

    /// <summary>Optional per contract — omitted from JSON when not applicable.</summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateTime? AddedAt { get; init; }
}
