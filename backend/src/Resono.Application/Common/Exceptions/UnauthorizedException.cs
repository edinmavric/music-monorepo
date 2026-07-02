namespace Resono.Application.Common.Exceptions;

/// <summary>401 — UNAUTHORIZED.</summary>
public sealed class UnauthorizedException : AppException
{
    public override string Code => "UNAUTHORIZED";

    public UnauthorizedException(string message) : base(message)
    {
    }
}
