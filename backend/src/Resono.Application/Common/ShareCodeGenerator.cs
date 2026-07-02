using System.Security.Cryptography;

namespace Resono.Application.Common;

/// <summary>
/// Generates 8-character share codes from an unambiguous alphabet
/// (no 0/O, 1/I/L) using a cryptographically secure RNG.
/// </summary>
public static class ShareCodeGenerator
{
    public const string Alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    public const int Length = 8;

    public static string Generate()
    {
        Span<char> chars = stackalloc char[Length];
        for (var i = 0; i < Length; i++)
        {
            chars[i] = Alphabet[RandomNumberGenerator.GetInt32(Alphabet.Length)];
        }

        return new string(chars);
    }
}
