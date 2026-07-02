using MongoDB.Driver;
using Resono.Application.Abstractions;
using Resono.Domain.Entities;

namespace Resono.Infrastructure.Persistence;

public class UserRepository : IUserRepository
{
    private readonly MongoDbContext _context;

    public UserRepository(MongoDbContext context)
    {
        _context = context;
    }

    public Task<User?> GetByIdAsync(string id, CancellationToken ct = default) =>
        _context.Users.Find(u => u.Id == id).FirstOrDefaultAsync(ct)!;

    public Task<User?> GetByEmailAsync(string email, CancellationToken ct = default) =>
        _context.Users.Find(u => u.Email == email).FirstOrDefaultAsync(ct)!;

    public Task<User?> GetByUsernameAsync(string username, CancellationToken ct = default) =>
        _context.Users.Find(u => u.Username == username).FirstOrDefaultAsync(ct)!;

    public Task<User?> GetByUsernameOrEmailAsync(string usernameOrEmail, CancellationToken ct = default)
    {
        var emailNormalized = usernameOrEmail.ToLowerInvariant();
        return _context.Users
            .Find(u => u.Username == usernameOrEmail || u.Email == emailNormalized)
            .FirstOrDefaultAsync(ct)!;
    }

    public Task<User?> GetByRefreshTokenHashAsync(string refreshTokenHash, CancellationToken ct = default) =>
        _context.Users.Find(u => u.RefreshTokenHash == refreshTokenHash).FirstOrDefaultAsync(ct)!;

    public Task InsertAsync(User user, CancellationToken ct = default) =>
        _context.Users.InsertOneAsync(user, cancellationToken: ct);

    public Task UpdateAsync(User user, CancellationToken ct = default) =>
        _context.Users.ReplaceOneAsync(u => u.Id == user.Id, user, cancellationToken: ct);
}
