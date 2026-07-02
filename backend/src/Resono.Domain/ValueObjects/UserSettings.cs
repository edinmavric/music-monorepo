using Resono.Domain.Enums;

namespace Resono.Domain.ValueObjects;

/// <summary>Per-user playback and download preferences.</summary>
public class UserSettings
{
    public DownloadMode DownloadMode { get; set; } = DownloadMode.Off;
    public AudioQuality AudioQuality { get; set; } = AudioQuality.Medium;
    public bool WifiOnlyDownloads { get; set; } = true;
}
