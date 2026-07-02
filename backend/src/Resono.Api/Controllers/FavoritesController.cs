using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Favorites;

namespace Resono.Api.Controllers;

[Route("api/me/favorites")]
[Authorize]
public class FavoritesController : ApiControllerBase
{
    private readonly IFavoritesService _favorites;

    public FavoritesController(IFavoritesService favorites)
    {
        _favorites = favorites;
    }

    [HttpGet]
    public async Task<ActionResult<FavoritesResponseDto>> Get(CancellationToken ct) =>
        Ok(await _favorites.GetAsync(CurrentUserId, ct));

    /// <summary>Idempotent: re-adding an existing favorite returns the unchanged list.</summary>
    [HttpPost]
    public async Task<ActionResult<FavoritesResponseDto>> Add([FromBody] TrackRefDto track, CancellationToken ct) =>
        Ok(await _favorites.AddAsync(CurrentUserId, track, ct));

    [HttpDelete("{videoId}")]
    public async Task<ActionResult<FavoritesResponseDto>> Remove(string videoId, CancellationToken ct) =>
        Ok(await _favorites.RemoveAsync(CurrentUserId, videoId, ct));
}
