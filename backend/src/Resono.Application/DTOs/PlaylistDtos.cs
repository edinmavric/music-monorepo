namespace Resono.Application.DTOs;

/// <summary>Contract shape <c>Playlist</c>.</summary>
public sealed record PlaylistDto
{
    public string Id { get; init; } = string.Empty;
    public string OwnerId { get; init; } = string.Empty;
    public string OwnerUsername { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string? CoverUrl { get; init; }
    public bool IsPublic { get; init; }
    public string ShareCode { get; init; } = string.Empty;
    public int TrackCount { get; init; }
    public int TotalDurationSec { get; init; }
    public IReadOnlyList<TrackRefDto> Tracks { get; init; } = Array.Empty<TrackRefDto>();
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; init; }
}

public sealed record PlaylistsResponseDto(IReadOnlyList<PlaylistDto> Playlists);

public sealed record CreatePlaylistRequest
{
    public string? Name { get; init; }
    public string? Description { get; init; }
    public bool IsPublic { get; init; }
}

public sealed record UpdatePlaylistRequest
{
    public string? Name { get; init; }
    public string? Description { get; init; }
    public bool? IsPublic { get; init; }
}

public sealed record ReorderRequest
{
    public List<string>? VideoIds { get; init; }
}
