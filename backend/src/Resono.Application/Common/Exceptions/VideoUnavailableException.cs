namespace Resono.Application.Common.Exceptions;

/// <summary>502 — VIDEO_UNAVAILABLE. The YouTube video is gone, private or region-blocked.</summary>
public sealed class VideoUnavailableException : AppException
{
    public override string Code => "VIDEO_UNAVAILABLE";

    public VideoUnavailableException(string videoId)
        : base($"Video '{videoId}' is unavailable (deleted, private or blocked).")
    {
    }
}
