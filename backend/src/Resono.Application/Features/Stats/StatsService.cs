using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Domain.Entities;

namespace Resono.Application.Features.Stats;

public interface IStatsService
{
    Task RecordEventsAsync(string userId, PostEventsRequest request, CancellationToken ct = default);
    Task<RecapDto> GetRecapAsync(string userId, string? period, CancellationToken ct = default);
}

public sealed class StatsService : IStatsService
{
    public const int MaxEventsPerBatch = 200;

    /// <summary>Extra slack over the track duration when clamping msListened (repeats/seeking jitter).</summary>
    public const long MsListenedSlack = 60_000;

    private readonly IListeningEventRepository _events;

    public StatsService(IListeningEventRepository events)
    {
        _events = events;
    }

    public async Task RecordEventsAsync(string userId, PostEventsRequest request, CancellationToken ct = default)
    {
        var incoming = request.Events;
        if (incoming is null)
            throw new ValidationException("events", "events is required.");
        if (incoming.Count > MaxEventsPerBatch)
            throw new ValidationException("events", $"At most {MaxEventsPerBatch} events per request.");

        var toInsert = new List<ListeningEvent>(incoming.Count);
        foreach (var dto in incoming)
        {
            if (string.IsNullOrWhiteSpace(dto.VideoId))
                throw new ValidationException("events", "Every event requires a videoId.");

            var durationSec = Math.Max(0, dto.DurationSec);
            var maxMs = (long)durationSec * 1000 + MsListenedSlack;
            var msListened = Math.Clamp(dto.MsListened, 0, maxMs);

            toInsert.Add(new ListeningEvent
            {
                UserId = userId,
                VideoId = dto.VideoId,
                Title = dto.Title,
                Author = dto.Author,
                DurationSec = durationSec,
                ThumbnailUrl = dto.ThumbnailUrl,
                Genre = GenreHeuristic.Classify(dto.Title, dto.Author),
                MsListened = msListened,
                StartedAt = DateTime.SpecifyKind(dto.StartedAt.ToUniversalTime(), DateTimeKind.Utc)
            });
        }

        if (toInsert.Count > 0)
        {
            await _events.InsertManyAsync(toInsert, ct);
        }
    }

    public async Task<RecapDto> GetRecapAsync(string userId, string? period, CancellationToken ct = default)
    {
        var effectivePeriod = string.IsNullOrWhiteSpace(period) ? "month" : period.Trim().ToLowerInvariant();
        var days = effectivePeriod switch
        {
            "week" => 7,
            "month" => 30,
            "year" => 365,
            _ => throw new ValidationException("period", "Period must be one of: week, month, year.")
        };

        var nowUtc = DateTime.UtcNow;
        var events = await _events.GetByUserSinceAsync(userId, nowUtc.AddDays(-days), ct);
        var activeDays = await _events.GetActiveDaysAsync(userId, nowUtc.AddDays(-400), ct);

        return RecapAggregator.Aggregate(effectivePeriod, events, activeDays, DateOnly.FromDateTime(nowUtc));
    }
}
