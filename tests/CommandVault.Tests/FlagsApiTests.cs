using System.Net.Http.Json;
using CommandVault.Api.Dtos;

namespace CommandVault.Tests;

public class FlagsApiTests : IDisposable
{
    private readonly VaultApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task GetAll_SameFlagInTwoCommands_HasDifferentMeanings()
    {
        var groups = await GetAllAsync();

        Assert.Contains("port", MeaningOf(groups, "docker run", "-p"));
        Assert.Contains("mapparna ovanför", MeaningOf(groups, "mkdir", "-p"));
    }

    [Fact]
    public async Task GetAll_NoDuplicates()
    {
        var groups = await GetAllAsync();

        Assert.Equal(groups.Count, groups.Select(g => g.Command).Distinct().Count());
        Assert.All(groups, g => Assert.Equal(g.Flags.Count, g.Flags.Select(f => f.Flag).Distinct().Count()));
    }

    private static string MeaningOf(List<FlagGroupDto> groups, string command, string flag)
        => groups.Single(g => g.Command == command).Flags.Single(f => f.Flag == flag).Meaning;

    private async Task<List<FlagGroupDto>> GetAllAsync()
        => (await _factory.CreateClient().GetFromJsonAsync<List<FlagGroupDto>>("/api/flags"))!;
}
