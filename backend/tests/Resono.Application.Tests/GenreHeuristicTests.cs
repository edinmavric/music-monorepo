using Resono.Application.Features.Stats;

namespace Resono.Application.Tests;

public class GenreHeuristicTests
{
    [Theory]
    [InlineData("Sicko Mode", "Travis Scott rap official", "hip-hop")]
    [InlineData("Lo-fi hip hop beats", "Chillhop", "hip-hop")]
    [InlineData("Master of Puppets", "Metallica thrash metal", "metal")]
    [InlineData("Symphony No. 9", "Berlin Philharmonic", "classical")]
    [InlineData("Take Five", "The Dave Brubeck Quartet jazz", "jazz")]
    [InlineData("Techno set Berlin", "Some DJ", "electronic")]
    [InlineData("Song (Remix)", "Artist", "electronic")]
    [InlineData("Neo soul grooves", "Artist", "r&b")]
    [InlineData("Reggaeton hits", "Latin artist", "latin")]
    [InlineData("Turbofolk klasika", "Balkan zvijezde", "balkan")]
    [InlineData("Acoustic session", "Folk singer", "folk")]
    [InlineData("Punk anthem", "The Clash", "rock")]
    [InlineData("K-Pop idol song", "Group", "pop")]
    [InlineData("Untitled track 7", "Unknown artist", "other")]
    public void Classify_MapsKeywordsToGenres(string title, string author, string expected)
    {
        Assert.Equal(expected, GenreHeuristic.Classify(title, author));
    }

    [Fact]
    public void Classify_PrefersMoreSpecificGenre()
    {
        // "metal" is checked before "rock", "hip-hop" before "pop".
        Assert.Equal("metal", GenreHeuristic.Classify("Heavy metal rock show", "Band"));
        Assert.Equal("hip-hop", GenreHeuristic.Classify("Pop rap crossover", "Artist"));
    }

    [Fact]
    public void Classify_DoesNotMatchInsideWords()
    {
        // "rapper" must not match \brap\b as a substring... but "Rapper" contains "rap" only word-internally.
        Assert.Equal("other", GenreHeuristic.Classify("Wrapped up warm", "Trapper Keeper"));
    }

    [Fact]
    public void Classify_HandlesNullInputs()
    {
        Assert.Equal("other", GenreHeuristic.Classify(null, null));
    }
}
