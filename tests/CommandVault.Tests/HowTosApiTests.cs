using System.Net.Http.Json;
using CommandVault.Api.Dtos;
using CommandVault.Core.Entities;
using CommandVault.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CommandVault.Tests;

public class HowTosApiTests : IDisposable
{
    private readonly VaultApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task GetAll_EmptyDatabase_ReturnsEmptyList()
    {
        var howTos = await _factory.CreateClient().GetFromJsonAsync<List<HowToDto>>("/api/howtos");

        Assert.Empty(howTos!);
    }

    [Fact]
    public async Task GetAll_ReturnsAllCommandsForTheSameTask()
    {
        var git = new Technology { Name = "Git", Color = "#F05032" };
        await SaveAsync(new HowTo
        {
            Title = "Ångra senaste commit",
            Tags = [new Tag { Name = "ångra" }],
            Commands =
            [
                new Command { Technology = git, Template = "git reset --soft HEAD~1", WhenToUse = "Inte pushad än" },
                new Command
                {
                    Technology = git,
                    Template = "git revert {{commit}}",
                    WhenToUse = "Redan pushad",
                    Parameters = [new Parameter { Name = "commit", DefaultValue = "HEAD" }]
                }
            ]
        });

        var howTos = await _factory.CreateClient().GetFromJsonAsync<List<HowToDto>>("/api/howtos");

        var howTo = Assert.Single(howTos!);
        Assert.Equal(["ångra"], howTo.Tags);
        Assert.Equal(2, howTo.Commands.Count);
        Assert.All(howTo.Commands, c => Assert.Equal(new TechnologyDto("Git", "#F05032"), c.Technology));

        var revert = howTo.Commands.Single(c => c.WhenToUse == "Redan pushad");
        Assert.Equal(new ParameterDto("commit", "HEAD"), Assert.Single(revert.Parameters));
    }

    [Fact]
    public async Task GetAll_DoesNotExposeNotes()
    {
        await SaveAsync(new HowTo { Title = "Test", Notes = [new Note { Text = "hemlig-server" }] });

        var json = await _factory.CreateClient().GetStringAsync("/api/howtos");

        Assert.DoesNotContain("hemlig-server", json);
    }

    [Fact]
    public async Task Database_TechnologyInUse_CannotBeDeleted()
    {
        var docker = new Technology { Name = "Docker" };
        await SaveAsync(new HowTo { Title = "Test", Commands = [new Command { Technology = docker, Template = "docker ps" }] });

        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<VaultContext>();
        context.Technologies.Remove(await context.Technologies.SingleAsync());

        await Assert.ThrowsAsync<DbUpdateException>(() => context.SaveChangesAsync());
    }

    private async Task SaveAsync(HowTo howTo)
    {
        using var scope = _factory.Services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<VaultContext>();
        context.HowTos.Add(howTo);
        await context.SaveChangesAsync();
    }
}
