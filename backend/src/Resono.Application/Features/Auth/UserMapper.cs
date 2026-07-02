using Resono.Application.DTOs;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Features.Auth;

public static class UserMapper
{
    public static UserDto ToDto(User user) => new()
    {
        Id = user.Id,
        Username = user.Username,
        Email = user.Email,
        CreatedAt = user.CreatedAt,
        Settings = ToDto(user.Settings)
    };

    public static UserSettingsDto ToDto(UserSettings settings) => new()
    {
        DownloadMode = settings.DownloadMode,
        AudioQuality = settings.AudioQuality,
        WifiOnlyDownloads = settings.WifiOnlyDownloads
    };
}
