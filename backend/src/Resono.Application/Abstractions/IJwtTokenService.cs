using Resono.Domain.Entities;

namespace Resono.Application.Abstractions;

/// <summary>A freshly minted refresh token: the raw value goes to the client, only the hash is persisted.</summary>
public sealed record RefreshTokenResult(string Token, string TokenHash, DateTime ExpiresAtUtc);

public interface IJwtTokenService
{
    string CreateAccessToken(User user);

    /// <summary>Random 64-byte base64url token + its SHA-256 hash + expiry (RefreshTokenDays from config).</summary>
    RefreshTokenResult CreateRefreshToken();

    /// <summary>SHA-256 (base64) hash used to look up / compare stored refresh tokens.</summary>
    string HashToken(string token);
}
