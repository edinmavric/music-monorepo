using Resono.Application.DTOs;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Features.Playlists;

public static class PlaylistMapper
{
    public static PlaylistDto ToDto(Playlist playlist, bool includeTracks = true) => new()
    {
        Id = playlist.Id,
        OwnerId = playlist.OwnerId,
        OwnerUsername = playlist.OwnerUsername,
        Name = playlist.Name,
        Description = playlist.Description,
        CoverUrl = playlist.CoverUrl,
        IsPublic = playlist.IsPublic,
        ShareCode = playlist.ShareCode,
        TrackCount = playlist.Tracks.Count,
        TotalDurationSec = playlist.Tracks.Sum(t => t.DurationSec),
        Tracks = includeTracks
            ? playlist.Tracks.Select(ToDto).ToList()
            : Array.Empty<TrackRefDto>(),
        CreatedAt = playlist.CreatedAt,
        UpdatedAt = playlist.UpdatedAt
    };

    public static TrackRefDto ToDto(TrackRef track) => new()
    {
        VideoId = track.VideoId,
        Title = track.Title,
        Author = track.Author,
        DurationSec = track.DurationSec,
        ThumbnailUrl = track.ThumbnailUrl,
        AddedAt = track.AddedAt
    };
}
