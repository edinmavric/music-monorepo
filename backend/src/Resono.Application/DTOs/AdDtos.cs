using Resono.Domain.Enums;

namespace Resono.Application.DTOs;

public sealed record AdDto
{
    public string Id { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string ImageUrl { get; init; } = string.Empty;
    public string TargetUrl { get; init; } = string.Empty;
    public AdCorner Corner { get; init; }
}

public sealed record AdsResponseDto(IReadOnlyList<AdDto> Ads);
