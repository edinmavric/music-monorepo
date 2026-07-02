namespace Resono.Application.Common.Exceptions;

/// <summary>404 — NOT_FOUND.</summary>
public sealed class NotFoundException : AppException
{
    public override string Code => "NOT_FOUND";

    public NotFoundException(string message) : base(message)
    {
    }
}
