namespace Resono.Infrastructure.Configuration;

public class JwtSettings
{
    /// <summary>HMAC-SHA256 signing secret. Override in production via the JWT__SECRET environment variable.</summary>
    public string Secret { get; set; } = string.Empty;

    public string Issuer { get; set; } = "Resono";
    public string Audience { get; set; } = "Resono";
    public int AccessTokenMinutes { get; set; } = 30;
    public int RefreshTokenDays { get; set; } = 30;
}
