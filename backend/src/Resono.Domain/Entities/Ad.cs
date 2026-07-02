using Resono.Domain.Enums;

namespace Resono.Domain.Entities;

/// <summary>A house ad shown as a small dismissible corner card in the app.</summary>
public class Ad
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public string TargetUrl { get; set; } = string.Empty;
    public AdCorner Corner { get; set; } = AdCorner.BottomRight;
    public bool Active { get; set; }
    public int Weight { get; set; } = 1;
    public DateTime StartsAt { get; set; }
    public DateTime EndsAt { get; set; }
}
