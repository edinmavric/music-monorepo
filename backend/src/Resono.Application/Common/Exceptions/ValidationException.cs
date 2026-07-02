namespace Resono.Application.Common.Exceptions;

/// <summary>400 — VALIDATION_ERROR.</summary>
public sealed class ValidationException : AppException
{
    public override string Code => "VALIDATION_ERROR";

    public IReadOnlyDictionary<string, string[]> Errors { get; }

    public ValidationException(IReadOnlyDictionary<string, string[]> errors)
        : base("One or more validation errors occurred.")
    {
        Errors = errors;
    }

    public ValidationException(string field, string error)
        : this(new Dictionary<string, string[]> { [field] = new[] { error } })
    {
    }
}
