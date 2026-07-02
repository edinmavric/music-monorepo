using Resono.Application.Features.Search;

namespace Resono.Application.Tests;

public class MusicRankingTests
{
    [Fact]
    public void TopicChannel_IsConfidentMusic()
    {
        Assert.True(MusicRanking.IsMusic("One More Time", "Daft Punk - Topic", 320));
    }

    [Fact]
    public void VevoChannel_IsConfidentMusic()
    {
        Assert.True(MusicRanking.IsMusic("Get Lucky", "DaftPunkVEVO", 248));
    }

    [Fact]
    public void OfficialAudioTitle_IsConfidentMusic()
    {
        Assert.True(MusicRanking.IsMusic("Around the World (Official Audio)", "Some Channel", 428));
    }

    [Fact]
    public void ArtistDashTitlePattern_WithSongDuration_IsMusic()
    {
        Assert.True(MusicRanking.IsMusic("Daft Punk - Harder Better Faster Stronger", "random uploads", 225));
    }

    [Fact]
    public void PlainVlog_IsNotMusic()
    {
        Assert.False(MusicRanking.IsMusic("My trip to Paris vlog", "TravelGuy", 600));
    }

    [Fact]
    public void TwoHourMix_IsHeavilyDemoted()
    {
        var mixScore = MusicRanking.Score("Best EDM Mix 2026 (2 Hours)", "MixChannel", 7200);
        var songScore = MusicRanking.Score("Song (Official Audio)", "Artist - Topic", 200);

        Assert.True(mixScore < 0);
        Assert.True(songScore > mixScore);
        Assert.False(MusicRanking.IsMusic("Best EDM Mix 2026 (2 Hours)", "MixChannel", 7200));
    }

    [Fact]
    public void PodcastEpisode_IsNotMusic()
    {
        Assert.False(MusicRanking.IsMusic("Deep Talks Podcast Episode 42", "Deep Talks", 3600));
    }

    [Fact]
    public void RemixTitle_IsNotPenalizedByMixKeyword()
    {
        // \bmix\b must not match inside "Remix".
        var remix = MusicRanking.Score("Artist - Song (Remix) [Official Audio]", "Label Official", 240);
        var mix = MusicRanking.Score("Artist - Song mix", "Label Official", 240);

        Assert.True(remix > mix);
        Assert.True(MusicRanking.IsMusic("Artist - Song (Remix) [Official Audio]", "Label Official", 240));
    }

    [Fact]
    public void VeryShortVideo_IsDemoted()
    {
        var shortScore = MusicRanking.Score("Song teaser", "Artist", 20);
        var fullScore = MusicRanking.Score("Song teaser", "Artist", 200);
        Assert.True(shortScore < fullScore);
    }

    [Fact]
    public void OverTwentyMinutes_IsDemotedBelowSongRange()
    {
        var longScore = MusicRanking.Score("Full Album Compilation", "Artist", 4000);
        Assert.True(longScore < 0);
    }

    [Fact]
    public void Rank_OrdersMusicFirst()
    {
        var items = new[]
        {
            ("My trip to Paris vlog", "TravelGuy", 600),
            ("One More Time (Official Audio)", "Daft Punk - Topic", 320),
            ("Deep Talks Podcast Episode 42", "Deep Talks", 3600),
            ("Get Lucky", "DaftPunkVEVO", 248)
        };

        var ranked = MusicRanking.Rank(items, x => (x.Item1, x.Item2, x.Item3));

        Assert.Equal("One More Time (Official Audio)", ranked[0].Item1);
        Assert.Equal("Get Lucky", ranked[1].Item1);
        Assert.Equal("Deep Talks Podcast Episode 42", ranked[^1].Item1);
    }

    [Fact]
    public void Rank_IsStableForEqualScores()
    {
        var items = new[] { ("A", "chan", 200), ("B", "chan", 200), ("C", "chan", 200) };
        var ranked = MusicRanking.Rank(items, x => (x.Item1, x.Item2, x.Item3));
        Assert.Equal(new[] { "A", "B", "C" }, ranked.Select(r => r.Item1).ToArray());
    }
}
