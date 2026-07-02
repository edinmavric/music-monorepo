using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Playlists;

namespace Resono.Api.Controllers;

[Route("api/playlists")]
[Authorize]
public class PlaylistsController : ApiControllerBase
{
    private readonly IPlaylistService _playlists;

    public PlaylistsController(IPlaylistService playlists)
    {
        _playlists = playlists;
    }

    /// <summary>Own playlists; tracks omitted (empty array) but counts populated.</summary>
    [HttpGet]
    public async Task<ActionResult<PlaylistsResponseDto>> GetMine(CancellationToken ct) =>
        Ok(await _playlists.GetMineAsync(CurrentUserId, ct));

    [HttpPost]
    public async Task<ActionResult<PlaylistDto>> Create([FromBody] CreatePlaylistRequest request, CancellationToken ct)
    {
        var playlist = await _playlists.CreateAsync(CurrentUserId, request, ct);
        return CreatedAtAction(nameof(GetById), new { id = playlist.Id }, playlist);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<PlaylistDto>> GetById(string id, CancellationToken ct) =>
        Ok(await _playlists.GetByIdAsync(CurrentUserId, id, ct));

    [HttpPut("{id}")]
    public async Task<ActionResult<PlaylistDto>> Update(string id, [FromBody] UpdatePlaylistRequest request, CancellationToken ct) =>
        Ok(await _playlists.UpdateAsync(CurrentUserId, id, request, ct));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct)
    {
        await _playlists.DeleteAsync(CurrentUserId, id, ct);
        return NoContent();
    }

    [HttpPost("{id}/tracks")]
    public async Task<ActionResult<PlaylistDto>> AddTrack(string id, [FromBody] TrackRefDto track, CancellationToken ct) =>
        Ok(await _playlists.AddTrackAsync(CurrentUserId, id, track, ct));

    [HttpDelete("{id}/tracks/{videoId}")]
    public async Task<ActionResult<PlaylistDto>> RemoveTrack(string id, string videoId, CancellationToken ct) =>
        Ok(await _playlists.RemoveTrackAsync(CurrentUserId, id, videoId, ct));

    [HttpPost("{id}/reorder")]
    public async Task<ActionResult<PlaylistDto>> Reorder(string id, [FromBody] ReorderRequest request, CancellationToken ct) =>
        Ok(await _playlists.ReorderAsync(CurrentUserId, id, request, ct));

    /// <summary>Public share endpoint — no auth, public playlists only.</summary>
    [HttpGet("shared/{shareCode}")]
    [AllowAnonymous]
    public async Task<ActionResult<PlaylistDto>> GetShared(string shareCode, CancellationToken ct) =>
        Ok(await _playlists.GetSharedAsync(shareCode, ct));

    /// <summary>Copies the shared playlist into the caller's library (fresh share code, name suffixed " (shared)").</summary>
    [HttpPost("shared/{shareCode}/import")]
    public async Task<ActionResult<PlaylistDto>> ImportShared(string shareCode, CancellationToken ct)
    {
        var playlist = await _playlists.ImportSharedAsync(CurrentUserId, shareCode, ct);
        return CreatedAtAction(nameof(GetById), new { id = playlist.Id }, playlist);
    }
}
