using System.Text.RegularExpressions;

namespace Resono.Application.Features.Search;

/// <summary>
/// Music-first ranking heuristics (spec §4). Scores a YouTube result's likelihood
/// of being an actual song; results are ordered by score (descending, stable) and
/// <c>filter=songs</c> keeps only results at/above <see cref="MusicConfidenceThreshold"/>.
/// </summary>
public static class MusicRanking
{
    public const double MusicConfidenceThreshold = 2.0;

    private static readonly Regex TopicChannel = new(@"-\s*Topic\s*$", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex OfficialAudio = new(@"official\s+audio", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex OfficialVideo = new(@"official\s+(music\s+)?video", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex Lyrics = new(@"\blyric(s)?\b|\blyric\s*video\b", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex PlainAudio = new(@"\baudio\b", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex FeatPattern = new(@"\b(feat\.?|ft\.?)\s", RegexOptions.IgnoreCase | RegexOptions.Compiled);
    private static readonly Regex ArtistTitlePattern = new(@"\S\s+[-–—]\s+\S", RegexOptions.Compiled);
    private static readonly Regex NonMusicKeywords = new(
        @"\bmix\b|\bmegamix\b|\bcompilation\b|\bpodcast\b|\bepisode\b|\bep\.\s*\d+|\bfull\s+album\b|\binterview\b|\breaction\b|\btutorial\b|\btrailer\b|\baudiobook\b",
        RegexOptions.IgnoreCase | RegexOptions.Compiled);

    /// <summary>Higher = more confident the result is a song.</summary>
    public static double Score(string title, string author, int durationSec)
    {
        title ??= string.Empty;
        author ??= string.Empty;
        var score = 0.0;

        // Channel signals — auto-generated topic channels and label channels are near-certain music.
        if (TopicChannel.IsMatch(author)) score += 3.0;
        if (author.Contains("VEVO", StringComparison.OrdinalIgnoreCase)) score += 2.5;
        if (author.Contains("Official", StringComparison.OrdinalIgnoreCase)) score += 1.0;

        // Title signals.
        if (OfficialAudio.IsMatch(title)) score += 2.0;
        else if (OfficialVideo.IsMatch(title)) score += 1.5;

        if (Lyrics.IsMatch(title)) score += 1.5;
        else if (PlainAudio.IsMatch(title)) score += 0.75;

        if (ArtistTitlePattern.IsMatch(title)) score += 0.75;
        if (FeatPattern.IsMatch(title)) score += 0.5;

        // Duration signals — songs are usually 1–12 minutes.
        score += durationSec switch
        {
            >= 60 and <= 720 => 1.5,
            > 720 and <= 1200 => 0.25,
            > 1200 => -3.0,
            _ => -1.5 // < 60s: shorts, teasers
        };

        // Non-music demotions: mixes, compilations, podcasts, episodes, ...
        if (NonMusicKeywords.IsMatch(title)) score -= 2.5;
        if (NonMusicKeywords.IsMatch(author)) score -= 1.0;

        return score;
    }

    public static bool IsMusic(string title, string author, int durationSec) =>
        Score(title, author, durationSec) >= MusicConfidenceThreshold;

    /// <summary>Stable re-rank by descending music score.</summary>
    public static IReadOnlyList<T> Rank<T>(IEnumerable<T> items, Func<T, (string Title, string Author, int DurationSec)> selector)
    {
        return items
            .OrderByDescending(item =>
            {
                var (title, author, durationSec) = selector(item);
                return Score(title, author, durationSec);
            })
            .ToList();
    }
}
