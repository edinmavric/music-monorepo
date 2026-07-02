using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Stats;

namespace Resono.Api.Controllers;

[Route("api/stats")]
[Authorize]
public class StatsController : ApiControllerBase
{
    private readonly IStatsService _stats;

    public StatsController(IStatsService stats)
    {
        _stats = stats;
    }

    /// <summary>Batched listening events (max 200 per request). Genre is derived server-side.</summary>
    [HttpPost("events")]
    public async Task<IActionResult> PostEvents([FromBody] PostEventsRequest request, CancellationToken ct)
    {
        await _stats.RecordEventsAsync(CurrentUserId, request, ct);
        return Accepted();
    }

    [HttpGet("recap")]
    public async Task<ActionResult<RecapDto>> GetRecap([FromQuery] string? period, CancellationToken ct) =>
        Ok(await _stats.GetRecapAsync(CurrentUserId, period, ct));
}
