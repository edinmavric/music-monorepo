using Resono.Domain.Entities;

namespace Resono.Application.Abstractions;

public interface IListeningEventRepository
{
    Task InsertManyAsync(IReadOnlyList<ListeningEvent> events, CancellationToken ct = default);

    /// <summary>All events for a user with <c>startedAt &gt;= fromUtc</c>.</summary>
    Task<IReadOnlyList<ListeningEvent>> GetByUserSinceAsync(string userId, DateTime fromUtc, CancellationToken ct = default);

    /// <summary>Distinct UTC calendar days (since <paramref name="fromUtc"/>) on which the user has at least one event.</summary>
    Task<IReadOnlyCollection<DateOnly>> GetActiveDaysAsync(string userId, DateTime fromUtc, CancellationToken ct = default);
}
