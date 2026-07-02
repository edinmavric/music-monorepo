using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Resono.Application.Common.Exceptions;

namespace Resono.Api.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>Id of the authenticated user (JWT <c>sub</c> claim).</summary>
    protected string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? User.FindFirstValue("sub")
        ?? throw new UnauthorizedException("Missing user identity.");
}
