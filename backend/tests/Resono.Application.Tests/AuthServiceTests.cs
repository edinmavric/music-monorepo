using NSubstitute;
using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Application.Features.Auth;
using Resono.Domain.Entities;

namespace Resono.Application.Tests;

public class AuthServiceTests
{
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly IPasswordHasher _hasher = Substitute.For<IPasswordHasher>();
    private readonly IJwtTokenService _tokens = Substitute.For<IJwtTokenService>();
    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _hasher.Hash(Arg.Any<string>()).Returns(ci => $"hashed:{ci.Arg<string>()}");
        _hasher.Verify(Arg.Any<string>(), Arg.Any<string>())
            .Returns(ci => ci.ArgAt<string>(1) == $"hashed:{ci.ArgAt<string>(0)}");

        _tokens.CreateAccessToken(Arg.Any<User>()).Returns("access-token");
        _tokens.CreateRefreshToken().Returns(
            new RefreshTokenResult("refresh-1", "hash-1", DateTime.UtcNow.AddDays(30)),
            new RefreshTokenResult("refresh-2", "hash-2", DateTime.UtcNow.AddDays(30)));
        _tokens.HashToken(Arg.Any<string>()).Returns(ci => $"lookup:{ci.Arg<string>()}");

        // Simulate Mongo assigning an id on insert.
        _users.InsertAsync(Arg.Do<User>(u => u.Id = "user-1"), Arg.Any<CancellationToken>())
            .Returns(Task.CompletedTask);

        _sut = new AuthService(_users, _hasher, _tokens);
    }

    private static RegisterRequest ValidRegister() =>
        new() { Username = "edin_10", Email = "Edin@Example.com", Password = "supersecret" };

    [Fact]
    public async Task Register_WithValidRequest_PersistsUserAndReturnsTokens()
    {
        var response = await _sut.RegisterAsync(ValidRegister());

        await _users.Received(1).InsertAsync(
            Arg.Is<User>(u =>
                u.Username == "edin_10" &&
                u.Email == "edin@example.com" && // normalized to lowercase
                u.PasswordHash == "hashed:supersecret" &&
                u.RefreshTokenHash == "hash-1"),
            Arg.Any<CancellationToken>());

        Assert.Equal("access-token", response.AccessToken);
        Assert.Equal("refresh-1", response.RefreshToken);
        Assert.Equal("user-1", response.User.Id);
        Assert.Equal("edin_10", response.User.Username);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ThrowsConflict()
    {
        _users.GetByEmailAsync("edin@example.com", Arg.Any<CancellationToken>()).Returns(new User());

        await Assert.ThrowsAsync<ConflictException>(() => _sut.RegisterAsync(ValidRegister()));
    }

    [Fact]
    public async Task Register_DuplicateUsername_ThrowsConflict()
    {
        _users.GetByUsernameAsync("edin_10", Arg.Any<CancellationToken>()).Returns(new User());

        await Assert.ThrowsAsync<ConflictException>(() => _sut.RegisterAsync(ValidRegister()));
    }

    [Theory]
    [InlineData("ab")]              // too short
    [InlineData("way way way way way too long username")]
    [InlineData("bad name!")]       // invalid chars
    public async Task Register_InvalidUsername_ThrowsValidation(string username)
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.RegisterAsync(ValidRegister() with { Username = username }));

        Assert.Contains("username", ex.Errors.Keys);
    }

    [Fact]
    public async Task Register_InvalidEmail_ThrowsValidation()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.RegisterAsync(ValidRegister() with { Email = "not-an-email" }));

        Assert.Contains("email", ex.Errors.Keys);
    }

    [Fact]
    public async Task Register_ShortPassword_ThrowsValidation()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.RegisterAsync(ValidRegister() with { Password = "short" }));

        Assert.Contains("password", ex.Errors.Keys);
    }

    [Fact]
    public async Task Login_WithValidCredentials_ReturnsTokensAndRotatesRefresh()
    {
        var user = new User { Id = "user-1", Username = "edin_10", Email = "edin@example.com", PasswordHash = "hashed:supersecret" };
        _users.GetByUsernameOrEmailAsync("edin_10", Arg.Any<CancellationToken>()).Returns(user);

        var response = await _sut.LoginAsync(new LoginRequest { UsernameOrEmail = "edin_10", Password = "supersecret" });

        Assert.Equal("refresh-1", response.RefreshToken);
        Assert.Equal("hash-1", user.RefreshTokenHash);
        await _users.Received(1).UpdateAsync(user, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Login_WrongPassword_ThrowsUnauthorized()
    {
        var user = new User { PasswordHash = "hashed:correct" };
        _users.GetByUsernameOrEmailAsync("edin_10", Arg.Any<CancellationToken>()).Returns(user);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginRequest { UsernameOrEmail = "edin_10", Password = "wrong-password" }));
    }

    [Fact]
    public async Task Login_UnknownUser_ThrowsUnauthorized()
    {
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.LoginAsync(new LoginRequest { UsernameOrEmail = "ghost", Password = "whatever123" }));
    }

    [Fact]
    public async Task Refresh_WithValidToken_RotatesRefreshToken()
    {
        var user = new User
        {
            Id = "user-1",
            RefreshTokenHash = "lookup:old-token",
            RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(10)
        };
        _users.GetByRefreshTokenHashAsync("lookup:old-token", Arg.Any<CancellationToken>()).Returns(user);

        var response = await _sut.RefreshAsync(new RefreshRequest { RefreshToken = "old-token" });

        Assert.Equal("refresh-1", response.RefreshToken);
        Assert.Equal("hash-1", user.RefreshTokenHash); // rotated: old hash replaced
        await _users.Received(1).UpdateAsync(user, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Refresh_ReuseOfRotatedToken_ThrowsUnauthorized()
    {
        // After rotation the old hash no longer matches any user.
        _users.GetByRefreshTokenHashAsync(Arg.Any<string>(), Arg.Any<CancellationToken>()).Returns((User?)null);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.RefreshAsync(new RefreshRequest { RefreshToken = "already-rotated" }));
    }

    [Fact]
    public async Task Refresh_ExpiredToken_ThrowsUnauthorized()
    {
        var user = new User
        {
            RefreshTokenHash = "lookup:stale",
            RefreshTokenExpiresAt = DateTime.UtcNow.AddMinutes(-1)
        };
        _users.GetByRefreshTokenHashAsync("lookup:stale", Arg.Any<CancellationToken>()).Returns(user);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.RefreshAsync(new RefreshRequest { RefreshToken = "stale" }));
    }

    [Fact]
    public async Task Refresh_MissingToken_ThrowsUnauthorized()
    {
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            _sut.RefreshAsync(new RefreshRequest { RefreshToken = "  " }));
    }
}
