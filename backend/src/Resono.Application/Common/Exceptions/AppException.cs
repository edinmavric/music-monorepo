namespace Resono.Application.Common.Exceptions;

/// <summary>
/// Base class for application exceptions that map to an HTTP status and a
/// machine-readable <c>code</c> extension in the ProblemDetails response.
/// </summary>
public abstract class AppException : Exception
{
    public abstract string Code { get; }

    protected AppException(string message) : base(message)
    {
    }
}
