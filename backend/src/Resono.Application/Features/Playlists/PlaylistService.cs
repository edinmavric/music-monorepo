using Resono.Application.Abstractions;
using Resono.Application.Common;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Features.Playlists;

public interface IPlaylistService
{
    Task<PlaylistsResponseDto> GetMineAsync(string userId, CancellationToken ct = default);
    Task<PlaylistDto> CreateAsync(string userId, CreatePlaylistRequest request, CancellationToken ct = default);
    Task<PlaylistDto> GetByIdAsync(string userId, string playlistId, CancellationToken ct = default);
    Task<PlaylistDto> UpdateAsync(string userId, string playlistId, UpdatePlaylistRequest request, CancellationToken ct = default);
    Task DeleteAsync(string userId, string playlistId, CancellationToken ct = default);
    Task<PlaylistDto> AddTrackAsync(string userId, string playlistId, TrackRefDto track, CancellationToken ct = default);
    Task<PlaylistDto> RemoveTrackAsync(string userId, string playlistId, string videoId, CancellationToken ct = default);
    Task<PlaylistDto> ReorderAsync(string userId, string playlistId, ReorderRequest request, CancellationToken ct = default);
    Task<PlaylistDto> GetSharedAsync(string shareCode, CancellationToken ct = default);
    Task<PlaylistDto> ImportSharedAsync(string userId, string shareCode, CancellationToken ct = default);
}

public sealed class PlaylistService : IPlaylistService
{
    public const string SharedNameSuffix = " (shared)";
    private const int MaxNameLength = 100;
    private const int MaxDescriptionLength = 1000;

    private readonly IPlaylistRepository _playlists;
    private readonly IUserRepository _users;

    public PlaylistService(IPlaylistRepository playlists, IUserRepository users)
    {
        _playlists = playlists;
        _users = users;
    }

    public async Task<PlaylistsResponseDto> GetMineAsync(string userId, CancellationToken ct = default)
    {
        var playlists = await _playlists.GetByOwnerAsync(userId, ct);
        return new PlaylistsResponseDto(playlists.Select(p => PlaylistMapper.ToDto(p, includeTracks: false)).ToList());
    }

    public async Task<PlaylistDto> CreateAsync(string userId, CreatePlaylistRequest request, CancellationToken ct = default)
    {
        var name = ValidateName(request.Name);
        var description = ValidateDescription(request.Description);

        var owner = await _users.GetByIdAsync(userId, ct)
                    ?? throw new UnauthorizedException("User no longer exists.");

        var now = DateTime.UtcNow;
        var playlist = new Playlist
        {
            OwnerId = owner.Id,
            OwnerUsername = owner.Username,
            Name = name,
            Description = description,
            CoverUrl = null,
            IsPublic = request.IsPublic,
            ShareCode = await GenerateUniqueShareCodeAsync(ct),
            CreatedAt = now,
            UpdatedAt = now
        };

        await _playlists.InsertAsync(playlist, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> GetByIdAsync(string userId, string playlistId, CancellationToken ct = default)
    {
        var playlist = await _playlists.GetByIdAsync(playlistId, ct);
        if (playlist is null || (playlist.OwnerId != userId && !playlist.IsPublic))
            throw new NotFoundException("Playlist not found.");

        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> UpdateAsync(string userId, string playlistId, UpdatePlaylistRequest request, CancellationToken ct = default)
    {
        var playlist = await GetOwnedAsync(userId, playlistId, ct);

        if (request.Name is not null)
            playlist.Name = ValidateName(request.Name);
        if (request.Description is not null)
            playlist.Description = ValidateDescription(request.Description);
        if (request.IsPublic.HasValue)
            playlist.IsPublic = request.IsPublic.Value;

        playlist.UpdatedAt = DateTime.UtcNow;
        await _playlists.UpdateAsync(playlist, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task DeleteAsync(string userId, string playlistId, CancellationToken ct = default)
    {
        var playlist = await GetOwnedAsync(userId, playlistId, ct);
        await _playlists.DeleteAsync(playlist.Id, ct);
    }

    public async Task<PlaylistDto> AddTrackAsync(string userId, string playlistId, TrackRefDto track, CancellationToken ct = default)
    {
        ValidateTrack(track);
        var playlist = await GetOwnedAsync(userId, playlistId, ct);

        if (playlist.Tracks.Any(t => t.VideoId == track.VideoId))
            throw new ConflictException("Track is already in the playlist.");

        playlist.Tracks.Add(new TrackRef
        {
            VideoId = track.VideoId,
            Title = track.Title,
            Author = track.Author,
            DurationSec = track.DurationSec,
            ThumbnailUrl = track.ThumbnailUrl,
            AddedAt = DateTime.UtcNow
        });

        playlist.UpdatedAt = DateTime.UtcNow;
        await _playlists.UpdateAsync(playlist, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> RemoveTrackAsync(string userId, string playlistId, string videoId, CancellationToken ct = default)
    {
        var playlist = await GetOwnedAsync(userId, playlistId, ct);

        var removed = playlist.Tracks.RemoveAll(t => t.VideoId == videoId);
        if (removed == 0)
            throw new NotFoundException("Track is not in the playlist.");

        playlist.UpdatedAt = DateTime.UtcNow;
        await _playlists.UpdateAsync(playlist, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> ReorderAsync(string userId, string playlistId, ReorderRequest request, CancellationToken ct = default)
    {
        var playlist = await GetOwnedAsync(userId, playlistId, ct);

        var videoIds = request.VideoIds ?? new List<string>();
        var current = playlist.Tracks.ToDictionary(t => t.VideoId);
        if (videoIds.Count != current.Count || videoIds.Distinct().Count() != videoIds.Count || videoIds.Any(id => !current.ContainsKey(id)))
            throw new ValidationException("videoIds", "videoIds must be a permutation of the playlist's current track ids.");

        playlist.Tracks = videoIds.Select(id => current[id]).ToList();
        playlist.UpdatedAt = DateTime.UtcNow;
        await _playlists.UpdateAsync(playlist, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> GetSharedAsync(string shareCode, CancellationToken ct = default)
    {
        var playlist = await FindPublicSharedAsync(shareCode, ct);
        return PlaylistMapper.ToDto(playlist);
    }

    public async Task<PlaylistDto> ImportSharedAsync(string userId, string shareCode, CancellationToken ct = default)
    {
        var shared = await FindPublicSharedAsync(shareCode, ct);
        var importer = await _users.GetByIdAsync(userId, ct)
                       ?? throw new UnauthorizedException("User no longer exists.");

        var now = DateTime.UtcNow;
        var name = shared.Name + SharedNameSuffix;
        if (name.Length > MaxNameLength)
            name = name[..MaxNameLength];

        var copy = new Playlist
        {
            OwnerId = importer.Id,
            OwnerUsername = importer.Username,
            Name = name,
            Description = shared.Description,
            CoverUrl = shared.CoverUrl,
            IsPublic = false,
            ShareCode = await GenerateUniqueShareCodeAsync(ct),
            Tracks = shared.Tracks.Select(t => new TrackRef
            {
                VideoId = t.VideoId,
                Title = t.Title,
                Author = t.Author,
                DurationSec = t.DurationSec,
                ThumbnailUrl = t.ThumbnailUrl,
                AddedAt = now
            }).ToList(),
            CreatedAt = now,
            UpdatedAt = now
        };

        await _playlists.InsertAsync(copy, ct);
        return PlaylistMapper.ToDto(copy);
    }

    private async Task<Playlist> FindPublicSharedAsync(string shareCode, CancellationToken ct)
    {
        var playlist = string.IsNullOrWhiteSpace(shareCode)
            ? null
            : await _playlists.GetByShareCodeAsync(shareCode.Trim().ToUpperInvariant(), ct);

        if (playlist is null || !playlist.IsPublic)
            throw new NotFoundException("Shared playlist not found.");

        return playlist;
    }

    private async Task<Playlist> GetOwnedAsync(string userId, string playlistId, CancellationToken ct)
    {
        var playlist = await _playlists.GetByIdAsync(playlistId, ct);

        // Non-owners get 404 (not 403) so playlist existence is never leaked.
        if (playlist is null || playlist.OwnerId != userId)
            throw new NotFoundException("Playlist not found.");

        return playlist;
    }

    private async Task<string> GenerateUniqueShareCodeAsync(CancellationToken ct)
    {
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var code = ShareCodeGenerator.Generate();
            if (await _playlists.GetByShareCodeAsync(code, ct) is null)
                return code;
        }

        throw new ConflictException("Could not allocate a unique share code, please retry.");
    }

    private static string ValidateName(string? name)
    {
        var trimmed = name?.Trim() ?? string.Empty;
        if (trimmed.Length is < 1 or > MaxNameLength)
            throw new ValidationException("name", $"Playlist name must be 1-{MaxNameLength} characters.");
        return trimmed;
    }

    private static string ValidateDescription(string? description)
    {
        var trimmed = description?.Trim() ?? string.Empty;
        if (trimmed.Length > MaxDescriptionLength)
            throw new ValidationException("description", $"Description must be at most {MaxDescriptionLength} characters.");
        return trimmed;
    }

    private static void ValidateTrack(TrackRefDto track)
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(track.VideoId))
            errors["videoId"] = new[] { "videoId is required." };
        if (string.IsNullOrWhiteSpace(track.Title))
            errors["title"] = new[] { "title is required." };
        if (track.DurationSec < 0)
            errors["durationSec"] = new[] { "durationSec must be >= 0." };
        if (errors.Count > 0)
            throw new ValidationException(errors);
    }
}
