using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Application.Features.Playlists;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Features.Favorites;

public interface IFavoritesService
{
    Task<FavoritesResponseDto> GetAsync(string userId, CancellationToken ct = default);
    Task<FavoritesResponseDto> AddAsync(string userId, TrackRefDto track, CancellationToken ct = default);
    Task<FavoritesResponseDto> RemoveAsync(string userId, string videoId, CancellationToken ct = default);
}

public sealed class FavoritesService : IFavoritesService
{
    private readonly IUserRepository _users;

    public FavoritesService(IUserRepository users)
    {
        _users = users;
    }

    public async Task<FavoritesResponseDto> GetAsync(string userId, CancellationToken ct = default)
    {
        var user = await GetUserAsync(userId, ct);
        return Map(user);
    }

    public async Task<FavoritesResponseDto> AddAsync(string userId, TrackRefDto track, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(track.VideoId))
            throw new ValidationException("videoId", "videoId is required.");
        if (string.IsNullOrWhiteSpace(track.Title))
            throw new ValidationException("title", "title is required.");

        var user = await GetUserAsync(userId, ct);

        // Idempotent: adding an existing favorite returns the current list unchanged.
        if (user.Favorites.All(f => f.VideoId != track.VideoId))
        {
            user.Favorites.Add(new TrackRef
            {
                VideoId = track.VideoId,
                Title = track.Title,
                Author = track.Author,
                DurationSec = track.DurationSec,
                ThumbnailUrl = track.ThumbnailUrl,
                AddedAt = DateTime.UtcNow
            });
            await _users.UpdateAsync(user, ct);
        }

        return Map(user);
    }

    public async Task<FavoritesResponseDto> RemoveAsync(string userId, string videoId, CancellationToken ct = default)
    {
        var user = await GetUserAsync(userId, ct);

        if (user.Favorites.RemoveAll(f => f.VideoId == videoId) > 0)
        {
            await _users.UpdateAsync(user, ct);
        }

        return Map(user);
    }

    private async Task<User> GetUserAsync(string userId, CancellationToken ct) =>
        await _users.GetByIdAsync(userId, ct) ?? throw new UnauthorizedException("User no longer exists.");

    private static FavoritesResponseDto Map(User user) =>
        new(user.Favorites.Select(PlaylistMapper.ToDto).ToList());
}
