namespace Resono.Domain.ValueObjects;

/// <summary>
/// A denormalized reference to a YouTube video treated as a track.
/// There is no track collection — tracks are embedded wherever referenced
/// (playlists, favorites, listening events).
/// </summary>
public class TrackRef
{
    public string VideoId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public int DurationSec { get; set; }
    public string ThumbnailUrl { get; set; } = string.Empty;
    public DateTime? AddedAt { get; set; }
}
