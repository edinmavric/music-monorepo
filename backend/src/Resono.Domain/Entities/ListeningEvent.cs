namespace Resono.Domain.Entities;

/// <summary>A single (partial) play of a track. Powers the recap statistics.</summary>
public class ListeningEvent
{
    public string Id { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string VideoId { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Author { get; set; } = string.Empty;
    public int DurationSec { get; set; }
    public string ThumbnailUrl { get; set; } = string.Empty;

    /// <summary>Heuristic genre derived server-side from title/author keywords.</summary>
    public string Genre { get; set; } = "other";

    public long MsListened { get; set; }
    public DateTime StartedAt { get; set; }
}
