namespace Resono.Application.DTOs;

public sealed record ListeningEventDto
{
    public string VideoId { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public int DurationSec { get; init; }
    public string ThumbnailUrl { get; init; } = string.Empty;
    public long MsListened { get; init; }
    public DateTime StartedAt { get; init; }
}

public sealed record PostEventsRequest
{
    public List<ListeningEventDto>? Events { get; init; }
}

/// <summary>Contract shape for a recap top track: <c>TrackRef &amp; { plays, minutes }</c>.</summary>
public sealed record TopTrackDto
{
    public string VideoId { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Author { get; init; } = string.Empty;
    public int DurationSec { get; init; }
    public string ThumbnailUrl { get; init; } = string.Empty;
    public int Plays { get; init; }
    public int Minutes { get; init; }
}

public sealed record TopArtistDto
{
    public string Author { get; init; } = string.Empty;
    public int Plays { get; init; }
    public int Minutes { get; init; }
}

public sealed record GenreShareDto
{
    public string Genre { get; init; } = string.Empty;
    public int Percent { get; init; }
}

public sealed record RecapDto
{
    public string Period { get; init; } = string.Empty;
    public int MinutesListened { get; init; }
    public int SongsPlayed { get; init; }
    public int UniqueSongs { get; init; }
    public IReadOnlyList<TopTrackDto> TopTracks { get; init; } = Array.Empty<TopTrackDto>();
    public IReadOnlyList<TopArtistDto> TopArtists { get; init; } = Array.Empty<TopArtistDto>();
    public IReadOnlyList<GenreShareDto> Genres { get; init; } = Array.Empty<GenreShareDto>();
    public IReadOnlyList<int> ListeningByHour { get; init; } = Array.Empty<int>();
    public int StreakDays { get; init; }
}
