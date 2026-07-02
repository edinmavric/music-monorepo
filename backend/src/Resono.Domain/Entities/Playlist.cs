using Resono.Domain.ValueObjects;

namespace Resono.Domain.Entities;

public class Playlist
{
    public string Id { get; set; } = string.Empty;
    public string OwnerId { get; set; } = string.Empty;

    /// <summary>Denormalized owner username so shared playlists render without a user lookup.</summary>
    public string OwnerUsername { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? CoverUrl { get; set; }
    public bool IsPublic { get; set; }
    public string ShareCode { get; set; } = string.Empty;
    public List<TrackRef> Tracks { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
