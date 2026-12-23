using System.Net;
using System.Net.Http.Json;
using CommandVault.Api.Dtos;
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
    public async Task Sync_EmptyDatabase_SavesAllCommands()
    {
        // Läser de riktiga filerna, så ett fel i någon av dem gör att testet går sönder
        var expected = StarterPackLoader.ReadFiles().Sum(f => f.HowTos.Sum(h => h.Commands.Count));

        await InContextAsync(context => new StarterPackLoader(context).SyncAsync());

        await InContextAsync(async context => Assert.Equal(expected, await context.Commands.CountAsync()));
    }

    [Fact]
    public async Task Sync_RunTwice_ChangesNothing()
    {
        await InContextAsync(context => new StarterPackLoader(context).SyncAsync());
        var before = await GetCommandsAsync();

        await InContextAsync(context => new StarterPackLoader(context).SyncAsync());

        Assert.Equal(before.Select(c => (c.Id, c.Template)), (await GetCommandsAsync()).Select(c => (c.Id, c.Template)));
    }

    [Fact]
    public async Task Sync_ChangedCommand_UpdatesTextButKeepsIdAndCopyCount()
    {
        await SyncAsync(FileWith("Bash", new StarterCommand("ls -la", "Gammal text")));
        await InContextAsync(context => context.Commands.ExecuteUpdateAsync(s => s.SetProperty(c => c.CopyCount, 7)));
        var before = Assert.Single(await GetCommandsAsync());

        await SyncAsync(FileWith("Bash", new StarterCommand("ls -la", "Ny text")));

        var after = Assert.Single(await GetCommandsAsync());
        Assert.Equal("Ny text", after.WhenToUse);
        Assert.Equal((before.Id, 7), (after.Id, after.CopyCount));
    }

    [Fact]
    public async Task Sync_CommandMovedToOtherTask_RemovesEmptyTask()
    {
        var command = new StarterCommand("ls -la");
        await SyncAsync(FileWith("Bash", command));

        await SyncAsync(new StarterFile(new StarterTechnology("Bash"), [new StarterHowTo("Visa filer", ["ls"], [command])]));

        Assert.Equal("Visa filer", Assert.Single(await GetCommandsAsync()).HowTo.Title);
        await InContextAsync(async context => Assert.Equal("Visa filer", (await context.HowTos.SingleAsync()).Title));
    }

    [Fact]
    public async Task Sync_CommandRemovedFromPack_KeepsOwnCommands()
    {
        await SyncAsync(FileWith("Bash", new StarterCommand("ls -la")));
        await AddOwnAsync("Lista filer", "ls -lah");

        await SyncAsync(FileWith("PowerShell", new StarterCommand("Get-ChildItem")));

        Assert.Equal(["Get-ChildItem", "ls -lah"], (await GetCommandsAsync()).Select(c => c.Template).Order());
    }

    [Fact]
    public async Task Sync_PackAddsCommandYouAlreadyHave_KeepsYours()
    {
        await SyncAsync(FileWith("Bash", new StarterCommand("ls -la")));
        await AddOwnAsync("Mitt sätt", "ls -lah");

        var flow = new StarterFlow("Leta", "", ["ls"], [new StarterStep("Titta", new StarterCommandReference("Bash", "ls -lah"))]);
        await SyncAsync([FileWith("Bash", new StarterCommand("ls -la"), new StarterCommand("ls -lah"))], [flow]);

        var own = Assert.Single(await GetCommandsAsync(), c => c.Template == "ls -lah");
        Assert.Equal((true, "Mitt sätt"), (own.IsOwn, own.HowTo.Title));

        // Flödet använder ditt kommando, så det går inte att ta bort
        var response = await _factory.CreateClient().DeleteAsync($"/api/commands/{own.Id}");
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Sync_ErrorInFlow_LeavesDatabaseUnchanged()
    {
        await SyncAsync(FileWith("Bash", new StarterCommand("ls -la")));
        var broken = new StarterFlow("Trasigt", "", [], [new StarterStep("Steg", new StarterCommandReference("Bash", "finns-inte"))]);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => SyncAsync([FileWith("Bash", new StarterCommand("pwd"))], [broken]));

        Assert.Equal("ls -la", Assert.Single(await GetCommandsAsync()).Template);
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

    private static StarterFile FileWith(string technology, params List<StarterCommand> commands)
        => new(new StarterTechnology(technology), [new StarterHowTo("Lista filer", ["ls"], commands)]);

    private Task SyncAsync(StarterFile file) => SyncAsync([file], []);

    private Task SyncAsync(List<StarterFile> files, List<StarterFlow> flows)
        => InContextAsync(context => new StarterPackLoader(context).SyncAsync(files, flows));

    // Går via API:et, precis som formuläret på sidan
    private async Task AddOwnAsync(string title, string template)
        => (await _factory.CreateClient().PostAsJsonAsync("/api/commands",
            new CreateCommandDto(title, "Bash", null, template, null, null, null))).EnsureSuccessStatusCode();

    private async Task<List<Command>> GetCommandsAsync()
    {
        List<Command> commands = [];
        await InContextAsync(async context =>
            commands = await context.Commands.Include(c => c.HowTo).OrderBy(c => c.Id).ToListAsync());
        return commands;
    }

    private async Task InContextAsync(Func<VaultContext, Task> action)
    {
        using var scope = _factory.Services.CreateScope();
        await action(scope.ServiceProvider.GetRequiredService<VaultContext>());
    }
}
