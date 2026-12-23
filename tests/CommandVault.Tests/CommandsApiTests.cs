using System.Net;
using System.Net.Http.Json;
using CommandVault.Api.Dtos;
using CommandVault.Core.Entities;
using CommandVault.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace CommandVault.Tests;

public class CommandsApiTests : IDisposable
{
    private readonly VaultApiFactory _factory = new();
    private readonly HttpClient _client;

    public CommandsApiTests() => _client = _factory.CreateClient();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task Create_NewTechnology_SavesCommandWithFieldsFromTemplate()
    {
        var response = await PostAsync(NewCommand("Lista poddar", "Kubernetes", "kubectl get pods -n {{namespace}}"));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var command = Assert.Single(Assert.Single(await GetHowTosAsync()).Commands);
        Assert.Equal(new TechnologyDto("Kubernetes", "#326ce5"), command.Technology);
        Assert.Equal("namespace", Assert.Single(command.Parameters).Name);
        Assert.True(command.IsOwn);
    }

    [Fact]
    public async Task Create_SameNamesInOtherCase_ReusesTaskTechnologyAndTags()
    {
        await PostAsync(NewCommand("Ångra ändring", "Git", "git restore .", "ångra"));
        await PostAsync(NewCommand("ångra ÄNDRING", "git", "git reset", "ÅNGRA", "nollställ"));

        var howTo = Assert.Single(await GetHowTosAsync());
        Assert.Equal(["Git", "Git"], howTo.Commands.Select(c => c.Technology.Name));
        Assert.Equal(["nollställ", "ångra"], howTo.Tags.Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task Create_CommandAlreadyExists_ReturnsConflictWithTitle()
    {
        await PostAsync(NewCommand("Visa status", "Git", "git status"));

        var response = await PostAsync(NewCommand("Något annat", "Git", " git status "));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("Visa status", await response.Content.ReadAsStringAsync());
        Assert.Single(await GetHowTosAsync());
    }

    [Theory]
    [InlineData("  ", "git status", "#326ce5")]
    [InlineData("Visa status", "", "#326ce5")]
    [InlineData("Visa status", "git status", "url(http://example.com)")]
    public async Task Create_InvalidInput_ReturnsBadRequest(string title, string template, string color)
    {
        var response = await PostAsync(NewCommand(title, "Git", template) with { Color = color });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Delete_LastCommand_RemovesTaskAndTechnology()
    {
        await PostAsync(NewCommand("Lista poddar", "Kubernetes", "kubectl get pods"));
        var id = (await GetHowTosAsync()).Single().Commands.Single().Id;

        var response = await _client.DeleteAsync($"/api/commands/{id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Empty(await GetHowTosAsync());
        using var scope = _factory.Services.CreateScope();
        Assert.Empty(scope.ServiceProvider.GetRequiredService<VaultContext>().Technologies);
    }

    [Fact]
    public async Task Delete_OtherCommandsRemain_KeepsTask()
    {
        await PostAsync(NewCommand("Visa status", "Git", "git status"));
        await PostAsync(NewCommand("Visa status", "Git", "git status -s"));
        var id = (await GetHowTosAsync()).Single().Commands.Single(c => c.Template == "git status").Id;

        await _client.DeleteAsync($"/api/commands/{id}");

        Assert.Equal("git status -s", Assert.Single(Assert.Single(await GetHowTosAsync()).Commands).Template);
    }

    [Fact]
    public async Task Delete_CommandFromStarterPack_ReturnsConflict()
    {
        using (var scope = _factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<VaultContext>();
            var git = new Technology { Name = "Git" };
            context.HowTos.Add(new HowTo { Title = "Visa status", Commands = [new Command { Technology = git, Template = "git status" }] });
            await context.SaveChangesAsync();
        }
        var id = (await GetHowTosAsync()).Single().Commands.Single().Id;

        var response = await _client.DeleteAsync($"/api/commands/{id}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Single(await GetHowTosAsync());
    }

    [Fact]
    public async Task Delete_UnknownId_ReturnsNotFound()
        => Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteAsync("/api/commands/999")).StatusCode);

    private static CreateCommandDto NewCommand(string title, string technology, string template, params string[] tags)
        => new(title, technology, "#326ce5", template, null, null, tags);

    private Task<HttpResponseMessage> PostAsync(CreateCommandDto dto) => _client.PostAsJsonAsync("/api/commands", dto);

    private async Task<List<HowToDto>> GetHowTosAsync()
        => (await _client.GetFromJsonAsync<List<HowToDto>>("/api/howtos"))!;
}
