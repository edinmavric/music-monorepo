namespace Resono.Application.Common.Exceptions;

/// <summary>502 — EXTRACTION_FAILED. Stream/metadata extraction from YouTube failed.</summary>
public sealed class ExtractionFailedException : AppException
{
    public override string Code => "EXTRACTION_FAILED";

    public ExtractionFailedException(string message, Exception? inner = null)
        : base(message)
    {
        if (inner is not null)
        {
            // Preserve for logs via Data; middleware only surfaces the message.
            Data["inner"] = inner.ToString();
        }
    }
}
