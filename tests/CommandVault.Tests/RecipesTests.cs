using System.Net.Http.Json;
using CommandVault.Api.Dtos;
using CommandVault.Core.Entities;
using CommandVault.Infrastructure;
using CommandVault.Infrastructure.StarterPack;
using Microsoft.Extensions.DependencyInjection;

namespace CommandVault.Tests;

public class RecipesTests : IDisposable
{
    private readonly VaultApiFactory _factory = new();

    public void Dispose() => _factory.Dispose();

    [Fact]
    public async Task GetAll_ReturnsStepsInOrder_AlsoWithoutCommand()
    {
        var git = new Technology { Name = "Git" };
        var command = new Command { Technology = git, Template = "git add .", HowTo = new HowTo { Title = "Test" } };
        using (var scope = _factory.Services.CreateScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<VaultContext>();
            context.Recipes.Add(new Recipe
            {
                Title = "Lösa en konflikt",
                Steps =
                [
                    new RecipeStep { Order = 2, Text = "Markera som löst", Command = command },
                    new RecipeStep { Order = 1, Text = "Öppna filen" }
                ]
            });
            await context.SaveChangesAsync();
        }

        var recipes = await _factory.CreateClient().GetFromJsonAsync<List<RecipeDto>>("/api/recipes");

        var steps = Assert.Single(recipes!).Steps;
        Assert.Equal(["Öppna filen", "Markera som löst"], steps.Select(s => s.Text));
        Assert.Null(steps[0].Command);
        Assert.Equal("git add .", steps[1].Command!.Template);
    }

    [Fact]
    public async Task StarterPack_LoadsAllFlows()
    {
        using (var scope = _factory.Services.CreateScope())
            await new StarterPackLoader(scope.ServiceProvider.GetRequiredService<VaultContext>()).LoadIfEmptyAsync();

        var recipes = await _factory.CreateClient().GetFromJsonAsync<List<RecipeDto>>("/api/recipes");

        Assert.Equal(StarterPackLoader.ReadFlows().Count, recipes!.Count);
        Assert.All(recipes, r => Assert.NotEmpty(r.Steps));
    }

    [Fact]
    public void BuildRecipes_UnknownCommand_ThrowsWithTitle()
    {
        var flow = new StarterFlow("Mitt flöde", "", [], [new StarterStep("Steg", new StarterCommandReference("Git", "git finns-inte"))]);

        var exception = Assert.Throws<InvalidOperationException>(() => StarterPackLoader.BuildRecipes([flow], []));

        Assert.Contains("Mitt flöde", exception.Message);
        Assert.Contains("git finns-inte", exception.Message);
    }
}
