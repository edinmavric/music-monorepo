using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Application.Features.Auth;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Features.Settings;

public interface ISettingsService
{
    Task<UserSettingsDto> GetAsync(string userId, CancellationToken ct = default);
    Task<UserSettingsDto> UpdateAsync(string userId, UserSettingsDto settings, CancellationToken ct = default);
}

public sealed class SettingsService : ISettingsService
{
    private readonly IUserRepository _users;

    public SettingsService(IUserRepository users)
    {
        _users = users;
    }

    public async Task<UserSettingsDto> GetAsync(string userId, CancellationToken ct = default)
    {
        var user = await GetUserAsync(userId, ct);
        return UserMapper.ToDto(user.Settings);
    }

    public async Task<UserSettingsDto> UpdateAsync(string userId, UserSettingsDto settings, CancellationToken ct = default)
    {
        var user = await GetUserAsync(userId, ct);

        user.Settings = new UserSettings
        {
            DownloadMode = settings.DownloadMode,
            AudioQuality = settings.AudioQuality,
            WifiOnlyDownloads = settings.WifiOnlyDownloads
        };

        await _users.UpdateAsync(user, ct);
        return UserMapper.ToDto(user.Settings);
    }

    private async Task<User> GetUserAsync(string userId, CancellationToken ct) =>
        await _users.GetByIdAsync(userId, ct) ?? throw new UnauthorizedException("User no longer exists.");
}
