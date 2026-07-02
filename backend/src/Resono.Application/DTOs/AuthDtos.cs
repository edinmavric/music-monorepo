using Resono.Domain.Enums;

namespace Resono.Application.DTOs;

public sealed record RegisterRequest
{
    public string? Username { get; init; }
    public string? Email { get; init; }
    public string? Password { get; init; }
}

public sealed record LoginRequest
{
    public string? UsernameOrEmail { get; init; }
    public string? Password { get; init; }
}

public sealed record RefreshRequest
{
    public string? RefreshToken { get; init; }
}

public sealed record UserSettingsDto
{
    public DownloadMode DownloadMode { get; init; } = DownloadMode.Off;
    public AudioQuality AudioQuality { get; init; } = AudioQuality.Medium;
    public bool WifiOnlyDownloads { get; init; } = true;
}

public sealed record UserDto
{
    public string Id { get; init; } = string.Empty;
    public string Username { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public DateTime CreatedAt { get; init; }
    public UserSettingsDto Settings { get; init; } = new();
}

public sealed record AuthResponseDto
{
    public string AccessToken { get; init; } = string.Empty;
    public string RefreshToken { get; init; } = string.Empty;
    public UserDto User { get; init; } = new();
}
