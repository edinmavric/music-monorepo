using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using MongoDB.Driver;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

/// <summary>Creates the required MongoDB indexes on startup (idempotent).</summary>
public class MongoIndexInitializer : IHostedService
{
    private readonly MongoDbContext _context;
    private readonly ILogger<MongoIndexInitializer> _logger;

    public MongoIndexInitializer(MongoDbContext context, ILogger<MongoIndexInitializer> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        var unique = new CreateIndexOptions { Unique = true };

        await _context.Users.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(u => u.Email), unique),
            new CreateIndexModel<User>(Builders<User>.IndexKeys.Ascending(u => u.Username), unique),
            new CreateIndexModel<User>(
                Builders<User>.IndexKeys.Ascending(u => u.RefreshTokenHash),
                new CreateIndexOptions { Sparse = true })
        }, cancellationToken);

        await _context.Playlists.Indexes.CreateManyAsync(new[]
        {
            new CreateIndexModel<Playlist>(Builders<Playlist>.IndexKeys.Ascending(p => p.OwnerId)),
            new CreateIndexModel<Playlist>(Builders<Playlist>.IndexKeys.Ascending(p => p.ShareCode), unique)
        }, cancellationToken);

        await _context.ListeningEvents.Indexes.CreateOneAsync(
            new CreateIndexModel<ListeningEvent>(
                Builders<ListeningEvent>.IndexKeys.Ascending(e => e.UserId).Ascending(e => e.StartedAt)),
            cancellationToken: cancellationToken);

        _logger.LogInformation("MongoDB indexes ensured");
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
