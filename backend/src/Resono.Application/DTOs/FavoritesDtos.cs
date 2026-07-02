namespace Resono.Application.DTOs;

public sealed record FavoritesResponseDto(IReadOnlyList<TrackRefDto> Tracks);
