using System.Text.RegularExpressions;
using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Domain.Entities;

namespace Resono.Application.Features.Auth;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponseDto> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<AuthResponseDto> RefreshAsync(RefreshRequest request, CancellationToken ct = default);
}

public sealed class AuthService : IAuthService
{
    private static readonly Regex UsernamePattern = new("^[a-zA-Z0-9_]{3,30}$", RegexOptions.Compiled);
    private static readonly Regex EmailPattern = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

    private readonly IUserRepository _users;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _tokens;

    public AuthService(IUserRepository users, IPasswordHasher passwordHasher, IJwtTokenService tokens)
    {
        _users = users;
        _passwordHasher = passwordHasher;
        _tokens = tokens;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var username = request.Username?.Trim() ?? string.Empty;
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        var password = request.Password ?? string.Empty;

        var errors = new Dictionary<string, string[]>();
        if (!UsernamePattern.IsMatch(username))
            errors["username"] = new[] { "Username must be 3-30 characters: letters, digits and underscores only." };
        if (!EmailPattern.IsMatch(email))
            errors["email"] = new[] { "A valid email address is required." };
        if (password.Length < 8)
            errors["password"] = new[] { "Password must be at least 8 characters long." };
        if (errors.Count > 0)
            throw new ValidationException(errors);

        if (await _users.GetByEmailAsync(email, ct) is not null)
            throw new ConflictException("Email is already registered.");
        if (await _users.GetByUsernameAsync(username, ct) is not null)
            throw new ConflictException("Username is already taken.");

        var refresh = _tokens.CreateRefreshToken();
        var user = new User
        {
            Username = username,
            Email = email,
            PasswordHash = _passwordHasher.Hash(password),
            CreatedAt = DateTime.UtcNow,
            RefreshTokenHash = refresh.TokenHash,
            RefreshTokenExpiresAt = refresh.ExpiresAtUtc
        };

        await _users.InsertAsync(user, ct);

        return BuildResponse(user, refresh.Token);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var identifier = request.UsernameOrEmail?.Trim() ?? string.Empty;
        var password = request.Password ?? string.Empty;
        if (identifier.Length == 0 || password.Length == 0)
            throw new ValidationException("usernameOrEmail", "Username/email and password are required.");

        var user = await _users.GetByUsernameOrEmailAsync(identifier, ct);
        if (user is null || !_passwordHasher.Verify(password, user.PasswordHash))
            throw new UnauthorizedException("Invalid credentials.");

        var refresh = await RotateRefreshTokenAsync(user, ct);
        return BuildResponse(user, refresh);
    }

    public async Task<AuthResponseDto> RefreshAsync(RefreshRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.RefreshToken))
            throw new UnauthorizedException("Refresh token is required.");

        var hash = _tokens.HashToken(request.RefreshToken);
        var user = await _users.GetByRefreshTokenHashAsync(hash, ct);

        // Unknown hash covers both bogus tokens and reuse of an already-rotated token.
        if (user is null)
            throw new UnauthorizedException("Invalid refresh token.");
        if (user.RefreshTokenExpiresAt is null || user.RefreshTokenExpiresAt.Value <= DateTime.UtcNow)
            throw new UnauthorizedException("Refresh token has expired.");

        var refresh = await RotateRefreshTokenAsync(user, ct);
        return BuildResponse(user, refresh);
    }

    private async Task<string> RotateRefreshTokenAsync(User user, CancellationToken ct)
    {
        var refresh = _tokens.CreateRefreshToken();
        user.RefreshTokenHash = refresh.TokenHash;
        user.RefreshTokenExpiresAt = refresh.ExpiresAtUtc;
        await _users.UpdateAsync(user, ct);
        return refresh.Token;
    }

    private AuthResponseDto BuildResponse(User user, string refreshToken) => new()
    {
        AccessToken = _tokens.CreateAccessToken(user),
        RefreshToken = refreshToken,
        User = UserMapper.ToDto(user)
    };
}
