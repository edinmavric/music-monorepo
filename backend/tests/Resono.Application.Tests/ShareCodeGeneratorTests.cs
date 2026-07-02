using Resono.Application.Common;

namespace Resono.Application.Tests;

public class ShareCodeGeneratorTests
{
    [Fact]
    public void Generate_ReturnsEightCharacters()
    {
        Assert.Equal(8, ShareCodeGenerator.Generate().Length);
    }

    [Fact]
    public void Generate_UsesOnlyUnambiguousAlphabet()
    {
        for (var i = 0; i < 200; i++)
        {
            var code = ShareCodeGenerator.Generate();
            Assert.All(code, c => Assert.Contains(c, ShareCodeGenerator.Alphabet));
        }
    }

    [Fact]
    public void Alphabet_ExcludesAmbiguousCharacters()
    {
        Assert.DoesNotContain('0', ShareCodeGenerator.Alphabet);
        Assert.DoesNotContain('O', ShareCodeGenerator.Alphabet);
        Assert.DoesNotContain('1', ShareCodeGenerator.Alphabet);
        Assert.DoesNotContain('I', ShareCodeGenerator.Alphabet);
        Assert.DoesNotContain('L', ShareCodeGenerator.Alphabet);
    }

    [Fact]
    public void Generate_ProducesDistinctCodes()
    {
        var codes = Enumerable.Range(0, 1000).Select(_ => ShareCodeGenerator.Generate()).ToHashSet();
        Assert.Equal(1000, codes.Count);
    }
}
