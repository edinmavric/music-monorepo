using Microsoft.Extensions.Options;
using MongoDB.Driver;
using Resono.Domain.Entities;
using Resono.Infrastructure.Configuration;

namespace Resono.Infrastructure.Persistence;

public class MongoDbContext
{
    public IMongoClient Client { get; }
    public IMongoDatabase Database { get; }

    public MongoDbContext(IOptions<MongoDbSettings> options)
    {
        BsonConfiguration.Register();
        var settings = options.Value;
        Client = new MongoClient(settings.ConnectionString);
        Database = Client.GetDatabase(settings.DatabaseName);
    }

    public IMongoCollection<User> Users => Database.GetCollection<User>("users");
    public IMongoCollection<Playlist> Playlists => Database.GetCollection<Playlist>("playlists");
    public IMongoCollection<ListeningEvent> ListeningEvents => Database.GetCollection<ListeningEvent>("listeningEvents");
    public IMongoCollection<Ad> Ads => Database.GetCollection<Ad>("ads");
}
