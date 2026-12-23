using CommandVault.Core.Entities;
using CommandVault.Infrastructure;
using CommandVault.Infrastructure.StarterPack;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CommandVault.Tests;

public class StarterPackTests : IDisposable
{
    private readonly VaultApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task LoadIfEmpty_EmptyDatabase_SavesAllCommands()
    {
        // Läser de riktiga filerna, så ett fel i någon av dem gör att testet går sönder
        var expected = StarterPackLoader.ReadFiles().Sum(f => f.HowTos.Sum(h => h.Commands.Count));

        await InContextAsync(context => new StarterPackLoader(context).LoadIfEmptyAsync());

        await InContextAsync(async context => Assert.Equal(expected, await context.Commands.CountAsync()));
    }

    [Fact]
    public async Task LoadIfEmpty_RunTwice_DoesNotDuplicate()
    {
        await InContextAsync(context => new StarterPackLoader(context).LoadIfEmptyAsync());
        var before = 0;
        await InContextAsync(async context => before = await context.Commands.CountAsync());

        await InContextAsync(context => new StarterPackLoader(context).LoadIfEmptyAsync());

        await InContextAsync(async context => Assert.Equal(before, await context.Commands.CountAsync()));
    }

    [Fact]
    public async Task LoadIfEmpty_DatabaseHasData_ChangesNothing()
    {
        await InContextAsync(async context =>
        {
            context.HowTos.Add(new HowTo { Title = "Min egen" });
            await context.SaveChangesAsync();
        });

        await InContextAsync(context => new StarterPackLoader(context).LoadIfEmptyAsync());

        await InContextAsync(async context => Assert.Equal("Min egen", (await context.HowTos.SingleAsync()).Title));
    }

    [Fact]
    public void BuildHowTos_SameTitleInTwoFiles_BecomesOneHowTo()
    {
        var howTos = StarterPackLoader.BuildHowTos(
        [
            FileWith("Bash", new StarterCommand("ls -la")),
            FileWith("PowerShell", new StarterCommand("Get-ChildItem"))
        ]);

        var howTo = Assert.Single(howTos);
        Assert.Equal(["Bash", "PowerShell"], howTo.Commands.Select(c => c.Technology.Name));
        Assert.Single(howTo.Tags);
    }

    [Fact]
    public void BuildHowTos_FieldWithoutParameter_ThrowsWithTitle()
    {
        var file = FileWith("Docker", new StarterCommand("docker logs {{container}}"));

        var exception = Assert.Throws<InvalidOperationException>(() => StarterPackLoader.BuildHowTos([file]));

        Assert.Contains("Lista filer", exception.Message);
        Assert.Contains("'container'", exception.Message);
    }

    private static StarterFile FileWith(string technology, StarterCommand command)
        => new(new StarterTechnology(technology), [new StarterHowTo("Lista filer", ["ls"], [command])]);

    private async Task InContextAsync(Func<VaultContext, Task> action)
    {
        using var scope = _factory.Services.CreateScope();
        await action(scope.ServiceProvider.GetRequiredService<VaultContext>());
    }
}
