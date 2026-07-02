using System.Globalization;
using MongoDB.Bson;
using MongoDB.Driver;
using Resono.Application.Abstractions;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

public class ListeningEventRepository : IListeningEventRepository
{
    private readonly MongoDbContext _context;

    public ListeningEventRepository(MongoDbContext context)
    {
        _context = context;
    }

    public Task InsertManyAsync(IReadOnlyList<ListeningEvent> events, CancellationToken ct = default) =>
        _context.ListeningEvents.InsertManyAsync(events, cancellationToken: ct);

    public async Task<IReadOnlyList<ListeningEvent>> GetByUserSinceAsync(string userId, DateTime fromUtc, CancellationToken ct = default) =>
        await _context.ListeningEvents
            .Find(e => e.UserId == userId && e.StartedAt >= fromUtc)
            .ToListAsync(ct);

    public async Task<IReadOnlyCollection<DateOnly>> GetActiveDaysAsync(string userId, DateTime fromUtc, CancellationToken ct = default)
    {
        // Aggregation: group by UTC calendar day so streaks stay cheap even with many events.
        var pipeline = new[]
        {
            new BsonDocument("$match", new BsonDocument
            {
                { "userId", userId },
                { "startedAt", new BsonDocument("$gte", fromUtc) }
            }),
            new BsonDocument("$group", new BsonDocument
            {
                { "_id", new BsonDocument("$dateToString", new BsonDocument
                    {
                        { "format", "%Y-%m-%d" },
                        { "date", "$startedAt" }
                    })
                }
            })
        };

        var days = await _context.ListeningEvents
            .Aggregate<BsonDocument>(pipeline, cancellationToken: ct)
            .ToListAsync(ct);

        return days
            .Select(d => DateOnly.ParseExact(d["_id"].AsString, "yyyy-MM-dd", CultureInfo.InvariantCulture))
            .ToHashSet();
    }
}
