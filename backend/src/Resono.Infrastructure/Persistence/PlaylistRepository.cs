using MongoDB.Driver;
using Resono.Application.Abstractions;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

public class PlaylistRepository : IPlaylistRepository
{
    private readonly MongoDbContext _context;

    public PlaylistRepository(MongoDbContext context)
    {
        _context = context;
    }

    public Task<Playlist?> GetByIdAsync(string id, CancellationToken ct = default) =>
        _context.Playlists.Find(p => p.Id == id).FirstOrDefaultAsync(ct)!;

    public async Task<IReadOnlyList<Playlist>> GetByOwnerAsync(string ownerId, CancellationToken ct = default) =>
        await _context.Playlists
            .Find(p => p.OwnerId == ownerId)
            .SortByDescending(p => p.UpdatedAt)
            .ToListAsync(ct);

    public Task<Playlist?> GetByShareCodeAsync(string shareCode, CancellationToken ct = default) =>
        _context.Playlists.Find(p => p.ShareCode == shareCode).FirstOrDefaultAsync(ct)!;

    public Task InsertAsync(Playlist playlist, CancellationToken ct = default) =>
        _context.Playlists.InsertOneAsync(playlist, cancellationToken: ct);

    public Task UpdateAsync(Playlist playlist, CancellationToken ct = default) =>
        _context.Playlists.ReplaceOneAsync(p => p.Id == playlist.Id, playlist, cancellationToken: ct);

    public Task DeleteAsync(string id, CancellationToken ct = default) =>
        _context.Playlists.DeleteOneAsync(p => p.Id == id, ct);
}
