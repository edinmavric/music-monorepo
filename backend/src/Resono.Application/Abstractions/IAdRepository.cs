using Resono.Domain.Entities;

namespace Resono.Application.Abstractions;

public interface IAdRepository
{
    /// <summary>Active ads whose [startsAt, endsAt] window contains <paramref name="nowUtc"/>, ordered by weight (desc).</summary>
    Task<IReadOnlyList<Ad>> GetActiveAsync(DateTime nowUtc, CancellationToken ct = default);
}
