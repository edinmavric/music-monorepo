using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Resono.Application.Abstractions;
using Resono.Infrastructure.Configuration;
using Resono.Infrastructure.Persistence;
using Resono.Infrastructure.Security;
using Resono.Infrastructure.Services;
using YoutubeExplode;

namespace Resono.Infrastructure.DependencyInjection;

public static class InfrastructureServiceCollectionExtensions
{
    /// <summary>Named HttpClient used by the stream proxy endpoint.</summary>
    public const string StreamHttpClient = "YoutubeStream";

    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<MongoDbSettings>(configuration.GetSection("Mongo"));
        services.Configure<JwtSettings>(configuration.GetSection("Jwt"));

        // Persistence
        services.AddSingleton<MongoDbContext>();
        services.AddSingleton<IUserRepository, UserRepository>();
        services.AddSingleton<IPlaylistRepository, PlaylistRepository>();
        services.AddSingleton<IListeningEventRepository, ListeningEventRepository>();
        services.AddSingleton<IAdRepository, AdRepository>();
        services.AddHostedService<MongoIndexInitializer>();

        // Security
        services.AddSingleton<IJwtTokenService, JwtTokenService>();
        services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();

        // YouTube
        services.AddMemoryCache();
        services.AddSingleton<YoutubeClient>();
        services.AddSingleton<IYoutubeService, YoutubeService>();

        // Long-running audio proxy requests: no client-side timeout (client disconnects cancel instead).
        services.AddHttpClient(StreamHttpClient, client => client.Timeout = Timeout.InfiniteTimeSpan);

        return services;
    }
}
