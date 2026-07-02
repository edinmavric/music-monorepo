namespace Resono.Domain.Exceptions;

/// <summary>Base exception for domain rule violations.</summary>
public class DomainException : Exception
{
    public DomainException(string message) : base(message)
    {
    }
}
