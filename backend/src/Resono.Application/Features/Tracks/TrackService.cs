using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;

namespace Resono.Application.Features.Tracks;

public interface ITrackService
{
    Task<TrackDetailsDto> GetTrackAsync(string videoId, CancellationToken ct = default);
}

public sealed class TrackService : ITrackService
{
    private readonly IYoutubeService _youtube;

    public TrackService(IYoutubeService youtube)
    {
        _youtube = youtube;
    }

    public async Task<TrackDetailsDto> GetTrackAsync(string videoId, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(videoId))
            throw new ValidationException("videoId", "A video id is required.");

        var details = await _youtube.GetTrackDetailsAsync(videoId.Trim(), ct);

        return new TrackDetailsDto
        {
            VideoId = details.VideoId,
            Title = details.Title,
            Author = details.Author,
            DurationSec = details.DurationSec,
            ThumbnailUrl = details.ThumbnailUrl,
            Description = details.Description,
            Related = details.Related.Select(r => new TrackRefDto
            {
                VideoId = r.VideoId,
                Title = r.Title,
                Author = r.Author,
                DurationSec = r.DurationSec,
                ThumbnailUrl = r.ThumbnailUrl
            }).ToList()
        };
    }
}
