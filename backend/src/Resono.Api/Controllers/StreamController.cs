using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;
using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Domain.Enums;
using Resono.Infrastructure.DependencyInjection;

namespace Resono.Api.Controllers;

/// <summary>
/// Ranged audio proxy. googlevideo stream URLs are IP-locked to the resolving
/// server, so the client streams through this endpoint. Auth accepts a Bearer
/// header or a <c>?token=</c> query parameter (wired via JwtBearerEvents).
/// </summary>
[Route("api/stream")]
[Authorize]
public class StreamController : ApiControllerBase
{
    private readonly IYoutubeService _youtube;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<StreamController> _logger;

    public StreamController(IYoutubeService youtube, IHttpClientFactory httpClientFactory, ILogger<StreamController> logger)
    {
        _youtube = youtube;
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    [HttpGet("{videoId}")]
    public async Task Get(string videoId, [FromQuery] string? quality)
    {
        var ct = HttpContext.RequestAborted;
        var audioQuality = ParseQuality(quality);

        var resolved = await _youtube.ResolveAudioStreamAsync(videoId, audioQuality, forceRefresh: false, ct);
        var upstream = await SendUpstreamAsync(resolved.Url, ct);

        if (!upstream.IsSuccessStatusCode)
        {
            // Cached URL may have expired (~6h googlevideo TTL) — re-resolve once and retry.
            _logger.LogWarning("Upstream returned {Status} for {VideoId}; re-resolving stream URL", (int)upstream.StatusCode, videoId);
            upstream.Dispose();

            resolved = await _youtube.ResolveAudioStreamAsync(videoId, audioQuality, forceRefresh: true, ct);
            upstream = await SendUpstreamAsync(resolved.Url, ct);
        }

        using (upstream)
        {
            if (!upstream.IsSuccessStatusCode)
            {
                throw new ExtractionFailedException($"Upstream stream request failed with status {(int)upstream.StatusCode}.");
            }

            Response.StatusCode = (int)upstream.StatusCode; // 200 or 206
            Response.Headers[HeaderNames.AcceptRanges] = "bytes";
            Response.ContentType = upstream.Content.Headers.ContentType?.ToString() ?? resolved.ContentType;

            if (upstream.Content.Headers.ContentLength is { } contentLength)
                Response.ContentLength = contentLength;
            if (upstream.Content.Headers.ContentRange is { } contentRange)
                Response.Headers[HeaderNames.ContentRange] = contentRange.ToString();

            HttpContext.Features.Get<IHttpResponseBodyFeature>()?.DisableBuffering();

            try
            {
                await using var stream = await upstream.Content.ReadAsStreamAsync(ct);
                await stream.CopyToAsync(Response.Body, ct);
            }
            catch (OperationCanceledException)
            {
                // Client disconnected mid-stream (seek, skip, app closed) — expected, swallow.
            }
            catch (IOException) when (ct.IsCancellationRequested)
            {
                // Also raised on abrupt client disconnects.
            }
        }
    }

    private async Task<HttpResponseMessage> SendUpstreamAsync(string url, CancellationToken ct)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, url);

        // Forward the client's Range header so seeking maps straight onto the upstream stream.
        if (Request.Headers.TryGetValue(HeaderNames.Range, out var range))
        {
            request.Headers.TryAddWithoutValidation(HeaderNames.Range, (string?)range);
        }

        var client = _httpClientFactory.CreateClient(InfrastructureServiceCollectionExtensions.StreamHttpClient);
        return await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
    }

    private static AudioQuality ParseQuality(string? quality) => quality?.Trim().ToLowerInvariant() switch
    {
        "low" => AudioQuality.Low,
        "high" => AudioQuality.High,
        _ => AudioQuality.Medium
    };
}
