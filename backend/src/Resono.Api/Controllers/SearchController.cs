using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.DTOs;
using Resono.Application.Features.Search;

namespace Resono.Api.Controllers;

[Route("api/search")]
[Authorize]
public class SearchController : ApiControllerBase
{
    private readonly ISearchService _search;

    public SearchController(ISearchService search)
    {
        _search = search;
    }

    /// <summary>Music-first ranked YouTube search. filter=songs (default) | videos | all.</summary>
    [HttpGet]
    public async Task<ActionResult<SearchResponseDto>> Search(
        [FromQuery] string? q, [FromQuery] string? filter, CancellationToken ct) =>
        Ok(await _search.SearchAsync(q, filter, ct));
}
