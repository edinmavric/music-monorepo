using Resono.Domain.Entities;

namespace Resono.Application.Abstractions;

public interface IPlaylistRepository
{
    Task<Playlist?> GetByIdAsync(string id, CancellationToken ct = default);
    Task<IReadOnlyList<Playlist>> GetByOwnerAsync(string ownerId, CancellationToken ct = default);
    Task<Playlist?> GetByShareCodeAsync(string shareCode, CancellationToken ct = default);
    Task InsertAsync(Playlist playlist, CancellationToken ct = default);
    Task UpdateAsync(Playlist playlist, CancellationToken ct = default);
    Task DeleteAsync(string id, CancellationToken ct = default);
}
