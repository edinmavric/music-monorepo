using MongoDB.Driver;
using Resono.Application.Abstractions;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

public class AdRepository : IAdRepository
{
    private readonly MongoDbContext _context;

    public AdRepository(MongoDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<Ad>> GetActiveAsync(DateTime nowUtc, CancellationToken ct = default) =>
        await _context.Ads
            .Find(a => a.Active && a.StartsAt <= nowUtc && a.EndsAt >= nowUtc)
            .SortByDescending(a => a.Weight)
            .ToListAsync(ct);
}
