using NSubstitute;
using Resono.Application.Abstractions;
using Resono.Application.Common.Exceptions;
using Resono.Application.DTOs;
using Resono.Application.Features.Playlists;
using Resono.Domain.Entities;
using Resono.Domain.ValueObjects;

namespace Resono.Application.Tests;

public class PlaylistServiceTests
{
    private readonly IPlaylistRepository _playlists = Substitute.For<IPlaylistRepository>();
    private readonly IUserRepository _users = Substitute.For<IUserRepository>();
    private readonly PlaylistService _sut;

    public PlaylistServiceTests()
    {
        _users.GetByIdAsync("owner-1", Arg.Any<CancellationToken>())
            .Returns(new User { Id = "owner-1", Username = "edin" });
        _users.GetByIdAsync("visitor-1", Arg.Any<CancellationToken>())
            .Returns(new User { Id = "visitor-1", Username = "visitor" });

        _playlists.InsertAsync(Arg.Do<Playlist>(p => p.Id = string.IsNullOrEmpty(p.Id) ? "pl-1" : p.Id), Arg.Any<CancellationToken>())
            .Returns(Task.CompletedTask);

        _sut = new PlaylistService(_playlists, _users);
    }

    private Playlist SeedPlaylist(bool isPublic = false, string[]? videoIds = null)
    {
        videoIds ??= Array.Empty<string>();
        var playlist = new Playlist
        {
            Id = "pl-1",
            OwnerId = "owner-1",
            OwnerUsername = "edin",
            Name = "Road Trip",
            IsPublic = isPublic,
            ShareCode = "ABCD2345",
            Tracks = videoIds.Select(id => new TrackRef
            {
                VideoId = id,
                Title = $"Track {id}",
                Author = "Artist",
                DurationSec = 200,
                AddedAt = DateTime.UtcNow.AddDays(-1)
            }).ToList(),
            CreatedAt = DateTime.UtcNow.AddDays(-2),
            UpdatedAt = DateTime.UtcNow.AddDays(-2)
        };

        _playlists.GetByIdAsync("pl-1", Arg.Any<CancellationToken>()).Returns(playlist);
        _playlists.GetByShareCodeAsync("ABCD2345", Arg.Any<CancellationToken>()).Returns(playlist);
        return playlist;
    }

    private static TrackRefDto Track(string videoId) => new()
    {
        VideoId = videoId,
        Title = $"Track {videoId}",
        Author = "Artist",
        DurationSec = 200,
        ThumbnailUrl = "https://t/img.jpg"
    };

    [Fact]
    public async Task Create_SetsOwnerShareCodeAndTimestamps()
    {
        var dto = await _sut.CreateAsync("owner-1", new CreatePlaylistRequest { Name = "  Chill  ", IsPublic = true });

        Assert.Equal("Chill", dto.Name); // trimmed
        Assert.Equal("owner-1", dto.OwnerId);
        Assert.Equal("edin", dto.OwnerUsername);
        Assert.True(dto.IsPublic);
        Assert.Equal(8, dto.ShareCode.Length);
        Assert.Equal(0, dto.TrackCount);
        Assert.NotEqual(default, dto.CreatedAt);
        await _playlists.Received(1).InsertAsync(Arg.Any<Playlist>(), Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task Create_BlankName_ThrowsValidation(string name)
    {
        await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.CreateAsync("owner-1", new CreatePlaylistRequest { Name = name }));
    }

    [Fact]
    public async Task Create_NameOver100Chars_ThrowsValidation()
    {
        await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.CreateAsync("owner-1", new CreatePlaylistRequest { Name = new string('x', 101) }));
    }

    [Fact]
    public async Task AddTrack_AppendsTrackWithFreshAddedAt()
    {
        SeedPlaylist(videoIds: new[] { "a" });

        var dto = await _sut.AddTrackAsync("owner-1", "pl-1", Track("b"));

        Assert.Equal(2, dto.TrackCount);
        Assert.Equal(400, dto.TotalDurationSec);
        var added = dto.Tracks.Single(t => t.VideoId == "b");
        Assert.NotNull(added.AddedAt);
        Assert.True(added.AddedAt > DateTime.UtcNow.AddMinutes(-1));
        await _playlists.Received(1).UpdateAsync(Arg.Any<Playlist>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task AddTrack_DuplicateVideoId_ThrowsConflict()
    {
        SeedPlaylist(videoIds: new[] { "a" });

        await Assert.ThrowsAsync<ConflictException>(() => _sut.AddTrackAsync("owner-1", "pl-1", Track("a")));
    }

    [Fact]
    public async Task AddTrack_ByNonOwner_ThrowsNotFound()
    {
        SeedPlaylist(isPublic: true, videoIds: new[] { "a" });

        // Even public playlists reject mutations from non-owners (as 404, not 403).
        await Assert.ThrowsAsync<NotFoundException>(() => _sut.AddTrackAsync("visitor-1", "pl-1", Track("b")));
    }

    [Fact]
    public async Task Reorder_WithValidPermutation_ReordersTracks()
    {
        SeedPlaylist(videoIds: new[] { "a", "b", "c" });

        var dto = await _sut.ReorderAsync("owner-1", "pl-1",
            new ReorderRequest { VideoIds = new List<string> { "c", "a", "b" } });

        Assert.Equal(new[] { "c", "a", "b" }, dto.Tracks.Select(t => t.VideoId).ToArray());
    }

    [Theory]
    [InlineData("a", "b")]           // missing id
    [InlineData("a", "b", "c", "d")] // unknown id
    [InlineData("a", "a", "b")]      // duplicate id
    public async Task Reorder_WithInvalidIdSet_ThrowsValidation(params string[] ids)
    {
        SeedPlaylist(videoIds: new[] { "a", "b", "c" });

        await Assert.ThrowsAsync<ValidationException>(() =>
            _sut.ReorderAsync("owner-1", "pl-1", new ReorderRequest { VideoIds = ids.ToList() }));
    }

    [Fact]
    public async Task GetById_PublicPlaylistOfAnotherUser_IsReadable()
    {
        SeedPlaylist(isPublic: true, videoIds: new[] { "a" });

        var dto = await _sut.GetByIdAsync("visitor-1", "pl-1");

        Assert.Equal("pl-1", dto.Id);
        Assert.Single(dto.Tracks);
    }

    [Fact]
    public async Task GetById_PrivatePlaylistOfAnotherUser_ThrowsNotFound()
    {
        SeedPlaylist(isPublic: false);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetByIdAsync("visitor-1", "pl-1"));
    }

    [Fact]
    public async Task GetShared_PrivatePlaylist_ThrowsNotFound()
    {
        SeedPlaylist(isPublic: false);

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.GetSharedAsync("ABCD2345"));
    }

    [Fact]
    public async Task ImportShared_CopiesPlaylistWithNewIdentity()
    {
        var source = SeedPlaylist(isPublic: true, videoIds: new[] { "a", "b" });

        var dto = await _sut.ImportSharedAsync("visitor-1", "ABCD2345");

        Assert.Equal("Road Trip (shared)", dto.Name);
        Assert.Equal("visitor-1", dto.OwnerId);
        Assert.Equal("visitor", dto.OwnerUsername);
        Assert.False(dto.IsPublic);
        Assert.NotEqual(source.ShareCode, dto.ShareCode);
        Assert.Equal(2, dto.TrackCount);
        Assert.All(dto.Tracks, t => Assert.True(t.AddedAt > DateTime.UtcNow.AddMinutes(-1))); // fresh addedAt
        await _playlists.Received(1).InsertAsync(Arg.Any<Playlist>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task RemoveTrack_MissingTrack_ThrowsNotFound()
    {
        SeedPlaylist(videoIds: new[] { "a" });

        await Assert.ThrowsAsync<NotFoundException>(() => _sut.RemoveTrackAsync("owner-1", "pl-1", "zzz"));
    }

    [Fact]
    public async Task GetMine_OmitsTracksButKeepsCounts()
    {
        var playlist = SeedPlaylist(videoIds: new[] { "a", "b" });
        _playlists.GetByOwnerAsync("owner-1", Arg.Any<CancellationToken>())
            .Returns(new List<Playlist> { playlist });

        var result = await _sut.GetMineAsync("owner-1");

        var dto = Assert.Single(result.Playlists);
        Assert.Empty(dto.Tracks);
        Assert.Equal(2, dto.TrackCount);
        Assert.Equal(400, dto.TotalDurationSec);
    }
}
