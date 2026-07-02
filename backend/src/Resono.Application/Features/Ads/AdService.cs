using Resono.Application.Abstractions;
using Resono.Application.DTOs;

namespace Resono.Application.Features.Ads;

public interface IAdService
{
    Task<AdsResponseDto> GetActiveAsync(CancellationToken ct = default);
}

public sealed class AdService : IAdService
{
    private readonly IAdRepository _ads;

    public AdService(IAdRepository ads)
    {
        _ads = ads;
    }

    public async Task<AdsResponseDto> GetActiveAsync(CancellationToken ct = default)
    {
        var ads = await _ads.GetActiveAsync(DateTime.UtcNow, ct);
        return new AdsResponseDto(ads.Select(a => new AdDto
        {
            Id = a.Id,
            Title = a.Title,
            ImageUrl = a.ImageUrl,
            TargetUrl = a.TargetUrl,
            Corner = a.Corner
        }).ToList());
    }
}
