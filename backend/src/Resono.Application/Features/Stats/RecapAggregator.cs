using Resono.Application.DTOs;
using Resono.Domain.Entities;

namespace Resono.Application.Features.Stats;

/// <summary>
/// Pure aggregation of listening events into the recap shape. Kept side-effect
/// free so it is directly unit-testable with synthetic events.
/// </summary>
public static class RecapAggregator
{
    public const int TopCount = 10;
    public const int MaxGenreBuckets = 6;

    public static RecapDto Aggregate(
        string period,
        IReadOnlyList<ListeningEvent> events,
        IReadOnlyCollection<DateOnly> activeDays,
        DateOnly todayUtc)
    {
        var totalMs = events.Sum(e => e.MsListened);

        var topTracks = events
            .GroupBy(e => e.VideoId)
            .Select(g =>
            {
                var last = g.OrderByDescending(e => e.StartedAt).First();
                return new TopTrackDto
                {
                    VideoId = g.Key,
                    Title = last.Title,
                    Author = last.Author,
                    DurationSec = last.DurationSec,
                    ThumbnailUrl = last.ThumbnailUrl,
                    Plays = g.Count(),
                    Minutes = ToMinutes(g.Sum(e => e.MsListened))
                };
            })
            .OrderByDescending(t => t.Plays)
            .ThenByDescending(t => t.Minutes)
            .Take(TopCount)
            .ToList();

        var topArtists = events
            .GroupBy(e => e.Author, StringComparer.OrdinalIgnoreCase)
            .Select(g => new TopArtistDto
            {
                Author = g.First().Author,
                Plays = g.Count(),
                Minutes = ToMinutes(g.Sum(e => e.MsListened))
            })
            .OrderByDescending(a => a.Plays)
            .ThenByDescending(a => a.Minutes)
            .Take(TopCount)
            .ToList();

        var listeningByHour = new int[24];
        foreach (var byHour in events.GroupBy(e => e.StartedAt.Hour))
        {
            listeningByHour[byHour.Key] = ToMinutes(byHour.Sum(e => e.MsListened));
        }

        return new RecapDto
        {
            Period = period,
            MinutesListened = ToMinutes(totalMs),
            SongsPlayed = events.Count,
            UniqueSongs = events.Select(e => e.VideoId).Distinct().Count(),
            TopTracks = topTracks,
            TopArtists = topArtists,
            Genres = ComputeGenreShares(events),
            ListeningByHour = listeningByHour,
            StreakDays = ComputeStreakDays(activeDays, todayUtc)
        };
    }

    /// <summary>Percent of plays per heuristic genre: top 6 genres + "other", integer percents summing to 100.</summary>
    public static IReadOnlyList<GenreShareDto> ComputeGenreShares(IReadOnlyList<ListeningEvent> events)
    {
        if (events.Count == 0)
        {
            return Array.Empty<GenreShareDto>();
        }

        var counts = events
            .GroupBy(e => string.IsNullOrWhiteSpace(e.Genre) ? GenreHeuristic.Other : e.Genre)
            .ToDictionary(g => g.Key, g => g.Count());

        var top = counts
            .Where(kv => kv.Key != GenreHeuristic.Other)
            .OrderByDescending(kv => kv.Value)
            .Take(MaxGenreBuckets)
            .ToList();

        var otherCount = counts.Values.Sum() - top.Sum(kv => kv.Value);
        if (otherCount > 0)
        {
            top.Add(new KeyValuePair<string, int>(GenreHeuristic.Other, otherCount));
        }

        // Largest-remainder rounding so integer percents sum to exactly 100.
        var total = (double)events.Count;
        var raw = top.Select(kv => (kv.Key, Exact: kv.Value * 100.0 / total)).ToList();
        var floors = raw.Select(r => (r.Key, Percent: (int)Math.Floor(r.Exact), Remainder: r.Exact - Math.Floor(r.Exact))).ToList();
        var missing = 100 - floors.Sum(f => f.Percent);
        var byRemainder = floors
            .Select((f, i) => (f.Key, f.Percent, f.Remainder, Index: i))
            .OrderByDescending(f => f.Remainder)
            .ToList();

        var adjusted = floors.Select(f => f.Percent).ToArray();
        for (var i = 0; i < missing && i < byRemainder.Count; i++)
        {
            adjusted[byRemainder[i].Index]++;
        }

        return floors
            .Select((f, i) => new GenreShareDto { Genre = f.Key, Percent = adjusted[i] })
            .Where(g => g.Percent > 0)
            .OrderByDescending(g => g.Percent)
            .ToList();
    }

    /// <summary>Consecutive days with ≥1 event, ending today (UTC). 0 when today has no events.</summary>
    public static int ComputeStreakDays(IReadOnlyCollection<DateOnly> activeDays, DateOnly todayUtc)
    {
        var days = activeDays.ToHashSet();
        var streak = 0;
        var cursor = todayUtc;
        while (days.Contains(cursor))
        {
            streak++;
            cursor = cursor.AddDays(-1);
        }

        return streak;
    }

    private static int ToMinutes(long ms) => (int)Math.Round(ms / 60000.0);
}
