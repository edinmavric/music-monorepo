using Microsoft.Extensions.DependencyInjection;
using Resono.Application.Features.Ads;
using Resono.Application.Features.Auth;
using Resono.Application.Features.Favorites;
using Resono.Application.Features.Playlists;
using Resono.Application.Features.Search;
using Resono.Application.Features.Settings;
using Resono.Application.Features.Stats;
using Resono.Application.Features.Tracks;

namespace Resono.Application.DependencyInjection;

public static class ApplicationServiceCollectionExtensions
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ISearchService, SearchService>();
        services.AddScoped<ITrackService, TrackService>();
        services.AddScoped<IPlaylistService, PlaylistService>();
        services.AddScoped<IFavoritesService, FavoritesService>();
        services.AddScoped<ISettingsService, SettingsService>();
        services.AddScoped<IStatsService, StatsService>();
        services.AddScoped<IAdService, AdService>();

        return services;
    }
}
