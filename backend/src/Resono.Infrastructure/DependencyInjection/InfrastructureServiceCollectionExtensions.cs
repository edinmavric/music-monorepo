using System.Net;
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

        // YouTube. Optionally route ALL YouTube traffic through a proxy — required
        // on datacenter hosts (e.g. Render) that YouTube blocks; point it at a
        // residential proxy. Both the resolver and the audio-byte proxy must share
        // the same proxy because googlevideo URLs are IP-locked to whoever resolved
        // them. Set:  Youtube__Proxy=http://user:pass@host:port  (empty = direct).
        var proxyUrl = configuration["Youtube:Proxy"];

        services.AddMemoryCache();
        // Resolver client (search / metadata / stream-URL resolution).
        services.AddSingleton(new YoutubeClient(
            new HttpClient(BuildYoutubeHandler(proxyUrl, decompress: true))));
        services.AddSingleton<IYoutubeService, YoutubeService>();

        // Long-running audio proxy requests: no client-side timeout (client disconnects cancel instead).
        services.AddHttpClient(StreamHttpClient, client => client.Timeout = Timeout.InfiniteTimeSpan)
            .ConfigurePrimaryHttpMessageHandler(() => BuildYoutubeHandler(proxyUrl, decompress: false));

        return services;
    }

    /// <summary>
    /// Builds an HttpClientHandler that optionally routes through <paramref name="proxyUrl"/>
    /// (with inline user:pass credentials). <paramref name="decompress"/> is enabled for the
    /// resolver and disabled for the raw audio byte-stream proxy.
    /// </summary>
    private static HttpClientHandler BuildYoutubeHandler(string? proxyUrl, bool decompress)
    {
        var handler = new HttpClientHandler();
        if (decompress)
            handler.AutomaticDecompression = DecompressionMethods.All;

        if (!string.IsNullOrWhiteSpace(proxyUrl))
        {
            var uri = new Uri(proxyUrl);
            var proxy = new WebProxy(new Uri($"{uri.Scheme}://{uri.Host}:{uri.Port}"));
            if (!string.IsNullOrEmpty(uri.UserInfo))
            {
                var creds = uri.UserInfo.Split(':', 2);
                proxy.Credentials = new NetworkCredential(
                    Uri.UnescapeDataString(creds[0]),
                    creds.Length > 1 ? Uri.UnescapeDataString(creds[1]) : string.Empty);
            }
            handler.Proxy = proxy;
            handler.UseProxy = true;
        }
        return handler;
    }
}
