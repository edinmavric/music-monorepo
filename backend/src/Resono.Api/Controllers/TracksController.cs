using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Tracks;

namespace Resono.Api.Controllers;

[Route("api/tracks")]
[Authorize]
public class TracksController : ApiControllerBase
{
    private readonly ITrackService _tracks;

    public TracksController(ITrackService tracks)
    {
        _tracks = tracks;
    }

    /// <summary>Video metadata + up to 15 music-ranked related tracks (radio/autoplay source).</summary>
    [HttpGet("{videoId}")]
    public async Task<ActionResult<TrackDetailsDto>> Get(string videoId, CancellationToken ct) =>
        Ok(await _tracks.GetTrackAsync(videoId, ct));
}
