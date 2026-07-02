using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Ads;

namespace Resono.Api.Controllers;

[Route("api/ads")]
[AllowAnonymous]
public class AdsController : ApiControllerBase
{
    private readonly IAdService _ads;

    public AdsController(IAdService ads)
    {
        _ads = ads;
    }

    /// <summary>Active house ads within their date window, ordered by weight (desc).</summary>
    [HttpGet("active")]
    public async Task<ActionResult<AdsResponseDto>> GetActive(CancellationToken ct) =>
        Ok(await _ads.GetActiveAsync(ct));
}
