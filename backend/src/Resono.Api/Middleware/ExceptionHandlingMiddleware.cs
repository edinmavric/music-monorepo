using System.Diagnostics;
using System.Text.Json;
using Resono.Application.Common.Exceptions;

namespace Resono.Api.Middleware;

/// <summary>
/// Maps application exceptions to RFC 7807 ProblemDetails responses with the
/// contract's <c>code</c> extension (VALIDATION_ERROR, UNAUTHORIZED, NOT_FOUND,
/// CONFLICT, VIDEO_UNAVAILABLE, EXTRACTION_FAILED).
/// </summary>
public class ExceptionHandlingMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger, IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // Client went away — nothing to report.
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                _logger.LogWarning(ex, "Exception after response started for {Path}", context.Request.Path);
                return;
            }

            await HandleAsync(context, ex);
        }
    }

    private async Task HandleAsync(HttpContext context, Exception ex)
    {
        var (status, title, code) = ex switch
        {
            ValidationException => (StatusCodes.Status400BadRequest, "Validation failed", "VALIDATION_ERROR"),
            UnauthorizedException => (StatusCodes.Status401Unauthorized, "Unauthorized", "UNAUTHORIZED"),
            NotFoundException => (StatusCodes.Status404NotFound, "Resource not found", "NOT_FOUND"),
            ConflictException => (StatusCodes.Status409Conflict, "Conflict", "CONFLICT"),
            VideoUnavailableException => (StatusCodes.Status502BadGateway, "Video unavailable", "VIDEO_UNAVAILABLE"),
            ExtractionFailedException => (StatusCodes.Status502BadGateway, "Extraction failed", "EXTRACTION_FAILED"),
            _ => (StatusCodes.Status500InternalServerError, "An unexpected error occurred", "INTERNAL_ERROR")
        };

        if (status >= 500 && ex is not AppException)
            _logger.LogError(ex, "Unhandled exception: {Message}", ex.Message);
        else
            _logger.LogWarning("Handled {ExceptionType} ({Code}): {Message}", ex.GetType().Name, code, ex.Message);

        context.Response.Clear();
        context.Response.StatusCode = status;
        context.Response.ContentType = "application/problem+json";

        var problem = new Dictionary<string, object?>
        {
            ["type"] = $"https://httpstatuses.com/{status}",
            ["title"] = title,
            ["status"] = status,
            ["detail"] = status == StatusCodes.Status500InternalServerError && !_env.IsDevelopment()
                ? "Internal server error"
                : ex.Message,
            ["code"] = code,
            ["traceId"] = Activity.Current?.Id ?? context.TraceIdentifier
        };

        if (ex is ValidationException validation)
            problem["errors"] = validation.Errors;

        await JsonSerializer.SerializeAsync(context.Response.Body, problem, JsonOptions, context.RequestAborted);
    }
}
