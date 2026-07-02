using Resono.Domain.ValueObjects;

namespace Resono.Domain.Entities;

public class User
{
    public string Id { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public UserSettings Settings { get; set; } = new();
    public List<TrackRef> Favorites { get; set; } = new();

    /// <summary>SHA-256 hash of the single currently-active refresh token (base64url raw token is never stored).</summary>
    public string? RefreshTokenHash { get; set; }
    public DateTime? RefreshTokenExpiresAt { get; set; }
}
