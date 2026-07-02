using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Settings;

namespace Resono.Api.Controllers;

[Route("api/me/settings")]
[Authorize]
public class SettingsController : ApiControllerBase
{
    private readonly ISettingsService _settings;

    public SettingsController(ISettingsService settings)
    {
        _settings = settings;
    }

    [HttpGet]
    public async Task<ActionResult<UserSettingsDto>> Get(CancellationToken ct) =>
        Ok(await _settings.GetAsync(CurrentUserId, ct));

    /// <summary>Full replace of the settings document.</summary>
    [HttpPut]
    public async Task<ActionResult<UserSettingsDto>> Update([FromBody] UserSettingsDto settings, CancellationToken ct) =>
        Ok(await _settings.UpdateAsync(CurrentUserId, settings, ct));
}
