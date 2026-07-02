namespace Resono.Application.Common.Exceptions;

/// <summary>409 — CONFLICT.</summary>
public sealed class ConflictException : AppException
{
    public override string Code => "CONFLICT";

    public ConflictException(string message) : base(message)
    {
    }
}
