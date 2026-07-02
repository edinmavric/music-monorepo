using System.Text.RegularExpressions;

namespace Resono.Application.Features.Stats;

/// <summary>
/// Keyword-based genre classifier over title + author. First matching genre
/// (checked in specificity order) wins; unknown → "other".
/// </summary>
public static class GenreHeuristic
{
    public const string Other = "other";

    public static readonly IReadOnlyList<string> Genres = new[]
    {
        "pop", "rock", "hip-hop", "electronic", "classical", "jazz",
        "folk", "metal", "r&b", "latin", "balkan", Other
    };

    // Checked in order: the more specific/reliable keywords first so e.g.
    // "metal" wins over "rock", "hip-hop" over "pop".
    private static readonly (string Genre, Regex Pattern)[] Rules =
    {
        ("balkan", Build(@"balkan|turbo[\s-]?folk|sevdah|sevdalinka|tamburica|narodna|kafana|cocek|čoček")),
        ("metal", Build(@"metal(core)?|thrash|djent|black\s+metal|death\s+metal")),
        ("hip-hop", Build(@"hip[\s-]?hop|\brap\b|\btrap\b|\bdrill\b|freestyle|\bmc\b")),
        ("r&b", Build(@"r&b|\brnb\b|\bsoul\b|neo[\s-]?soul|\bmotown\b")),
        ("electronic", Build(@"\bedm\b|electro(nic|nica)?|\bhouse\b|techno|trance|dubstep|drum\s*(and|&|n)\s*bass|\bdnb\b|synthwave|\bremix\b|\bdance\b|garage|hardstyle")),
        ("classical", Build(@"classical|symphony|orchestr|concerto|sonata|philharmonic|\bopera\b|\bpiano\s+concert")),
        ("jazz", Build(@"\bjazz\b|bebop|\bswing\b|saxophone|big\s+band")),
        ("latin", Build(@"\blatin\b|reggaeton|\bsalsa\b|bachata|cumbia|mariachi|flamenco|dembow")),
        ("folk", Build(@"\bfolk\b|acoustic|\bcountry\b|bluegrass|singer[\s-]?songwriter|\bballad\b")),
        ("rock", Build(@"\brock\b|\bpunk\b|grunge|\balternative\b|\bindie\b")),
        ("pop", Build(@"\bpop\b|k[\s-]?pop|\bhit\b|\bboy\s?band\b")),
    };

    private static Regex Build(string pattern) =>
        new(pattern, RegexOptions.IgnoreCase | RegexOptions.Compiled | RegexOptions.CultureInvariant);

    public static string Classify(string? title, string? author)
    {
        var text = $"{title} {author}";
        foreach (var (genre, pattern) in Rules)
        {
            if (pattern.IsMatch(text))
            {
                return genre;
            }
        }

        return Other;
    }
}
