using MongoDB.Bson;
using MongoDB.Bson.Serialization;
using MongoDB.Bson.Serialization.Conventions;
using MongoDB.Bson.Serialization.IdGenerators;
using MongoDB.Bson.Serialization.Serializers;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

/// <summary>
/// Global BSON conventions: camelCase element names, enums stored as strings,
/// string ids backed by ObjectId, and forward-compatible extra-element handling.
/// </summary>
public static class BsonConfiguration
{
    private static int _registered;

    public static void Register()
    {
        if (Interlocked.Exchange(ref _registered, 1) == 1) return;

        var pack = new ConventionPack
        {
            new CamelCaseElementNameConvention(),
            new IgnoreExtraElementsConvention(true),
            new EnumRepresentationConvention(BsonType.String),
            new IgnoreIfNullConvention(false)
        };
        ConventionRegistry.Register("ResonoConventions", pack, _ => true);

        RegisterStringObjectIdId<User>();
        RegisterStringObjectIdId<Playlist>();
        RegisterStringObjectIdId<ListeningEvent>();
        RegisterStringObjectIdId<Ad>();
    }

    private static void RegisterStringObjectIdId<T>()
    {
        if (BsonClassMap.IsClassMapRegistered(typeof(T))) return;
        BsonClassMap.RegisterClassMap<T>(cm =>
        {
            cm.AutoMap();
            var idMember = cm.IdMemberMap;
            if (idMember is not null)
            {
                idMember.SetSerializer(new StringSerializer(BsonType.ObjectId));
                idMember.SetIdGenerator(StringObjectIdGenerator.Instance);
            }
        });
    }
}
