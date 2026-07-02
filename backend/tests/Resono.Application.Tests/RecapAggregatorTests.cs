using Resono.Application.Features.Stats;
using Resono.Domain.Entities;

namespace Resono.Application.Tests;

public class RecapAggregatorTests
{
    private static readonly DateOnly Today = new(2026, 7, 2);

    private static ListeningEvent Event(
        string videoId, string title = "Track", string author = "Artist",
        long msListened = 180_000, int startHour = 10, string genre = "pop", int dayOffset = 0)
        => new()
        {
            UserId = "u1",
            VideoId = videoId,
            Title = title,
            Author = author,
            DurationSec = 200,
            ThumbnailUrl = "https://t/img.jpg",
            Genre = genre,
            MsListened = msListened,
            StartedAt = new DateTime(2026, 7, 2, startHour, 0, 0, DateTimeKind.Utc).AddDays(dayOffset)
        };

    [Fact]
    public void Aggregate_ComputesMinutesSongsAndUniqueCounts()
    {
        var events = new[]
        {
            Event("a", msListened: 120_000),
            Event("a", msListened: 60_000),
            Event("b", msListened: 240_000)
        };

        var recap = RecapAggregator.Aggregate("week", events, new[] { Today }, Today);

        Assert.Equal("week", recap.Period);
        Assert.Equal(7, recap.MinutesListened); // (120 + 60 + 240)s of ms = 7 minutes
        Assert.Equal(3, recap.SongsPlayed);
        Assert.Equal(2, recap.UniqueSongs);
    }

    [Fact]
    public void Aggregate_TopTracksOrderedByPlaysWithMinutes()
    {
        var events = new[]
        {
            Event("hit", title: "Hit Song", msListened: 60_000),
            Event("hit", title: "Hit Song", msListened: 60_000),
            Event("hit", title: "Hit Song", msListened: 60_000),
            Event("meh", title: "Other Song", msListened: 600_000)
        };

        var recap = RecapAggregator.Aggregate("month", events, new[] { Today }, Today);

        Assert.Equal("hit", recap.TopTracks[0].VideoId);
        Assert.Equal(3, recap.TopTracks[0].Plays);
        Assert.Equal(3, recap.TopTracks[0].Minutes);
        Assert.Equal("meh", recap.TopTracks[1].VideoId);
        Assert.Equal(10, recap.TopTracks[1].Minutes);
    }

    [Fact]
    public void Aggregate_TopTracksCappedAtTen()
    {
        var events = Enumerable.Range(0, 15).Select(i => Event($"v{i}")).ToArray();
        var recap = RecapAggregator.Aggregate("year", events, new[] { Today }, Today);
        Assert.Equal(10, recap.TopTracks.Count);
    }

    [Fact]
    public void Aggregate_TopArtistsGroupTracksPerAuthor()
    {
        var events = new[]
        {
            Event("a", author: "Daft Punk", msListened: 120_000),
            Event("b", author: "Daft Punk", msListened: 120_000),
            Event("c", author: "Queen", msListened: 60_000)
        };

        var recap = RecapAggregator.Aggregate("month", events, new[] { Today }, Today);

        Assert.Equal("Daft Punk", recap.TopArtists[0].Author);
        Assert.Equal(2, recap.TopArtists[0].Plays);
        Assert.Equal(4, recap.TopArtists[0].Minutes);
        Assert.Equal("Queen", recap.TopArtists[1].Author);
    }

    [Fact]
    public void Aggregate_ListeningByHourHas24MinuteBuckets()
    {
        var events = new[]
        {
            Event("a", msListened: 120_000, startHour: 8),
            Event("b", msListened: 60_000, startHour: 8),
            Event("c", msListened: 300_000, startHour: 22)
        };

        var recap = RecapAggregator.Aggregate("week", events, new[] { Today }, Today);

        Assert.Equal(24, recap.ListeningByHour.Count);
        Assert.Equal(3, recap.ListeningByHour[8]);
        Assert.Equal(5, recap.ListeningByHour[22]);
        Assert.Equal(0, recap.ListeningByHour[0]);
    }

    [Fact]
    public void GenreShares_SumToExactly100()
    {
        var events = new[]
        {
            Event("a", genre: "pop"), Event("b", genre: "pop"), Event("c", genre: "rock"),
            Event("d", genre: "jazz"), Event("e", genre: "metal"), Event("f", genre: "latin"),
            Event("g", genre: "balkan")
        };

        var shares = RecapAggregator.ComputeGenreShares(events);

        Assert.Equal(100, shares.Sum(s => s.Percent));
    }

    [Fact]
    public void GenreShares_TopSixPlusOtherBucket()
    {
        var events = new List<ListeningEvent>();
        var genres = new[] { "pop", "rock", "jazz", "metal", "latin", "balkan", "folk", "electronic" };
        foreach (var (genre, index) in genres.Select((g, i) => (g, i)))
        {
            for (var n = 0; n <= index; n++) events.Add(Event($"{genre}{n}", genre: genre));
        }

        var shares = RecapAggregator.ComputeGenreShares(events);

        Assert.True(shares.Count <= RecapAggregator.MaxGenreBuckets + 1);
        Assert.Contains(shares, s => s.Genre == "other"); // pop+rock folded into "other"
        Assert.Equal(100, shares.Sum(s => s.Percent));
        Assert.DoesNotContain(shares, s => s.Genre == "pop"); // smallest bucket folded away
    }

    [Fact]
    public void GenreShares_EmptyEvents_ReturnsEmptyList()
    {
        Assert.Empty(RecapAggregator.ComputeGenreShares(Array.Empty<ListeningEvent>()));
    }

    [Fact]
    public void Streak_CountsConsecutiveDaysEndingToday()
    {
        var days = new[] { Today, Today.AddDays(-1), Today.AddDays(-2), Today.AddDays(-5) };
        Assert.Equal(3, RecapAggregator.ComputeStreakDays(days, Today));
    }

    [Fact]
    public void Streak_IsZeroWhenTodayHasNoEvents()
    {
        var days = new[] { Today.AddDays(-1), Today.AddDays(-2) };
        Assert.Equal(0, RecapAggregator.ComputeStreakDays(days, Today));
    }

    [Fact]
    public void Streak_BreaksOnGap()
    {
        var days = new[] { Today, Today.AddDays(-2), Today.AddDays(-3) };
        Assert.Equal(1, RecapAggregator.ComputeStreakDays(days, Today));
    }

    [Fact]
    public void Aggregate_EmptyEvents_ProducesZeroedRecap()
    {
        var recap = RecapAggregator.Aggregate("year", Array.Empty<ListeningEvent>(), Array.Empty<DateOnly>(), Today);

        Assert.Equal(0, recap.MinutesListened);
        Assert.Equal(0, recap.SongsPlayed);
        Assert.Equal(0, recap.UniqueSongs);
        Assert.Empty(recap.TopTracks);
        Assert.Empty(recap.TopArtists);
        Assert.Empty(recap.Genres);
        Assert.Equal(24, recap.ListeningByHour.Count);
        Assert.All(recap.ListeningByHour, m => Assert.Equal(0, m));
        Assert.Equal(0, recap.StreakDays);
    }
}
