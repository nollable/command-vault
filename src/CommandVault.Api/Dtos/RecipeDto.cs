using CommandVault.Core.Entities;

namespace CommandVault.Api.Dtos;

public record RecipeDto(
    int Id,
    string Title,
    string? Description,
    IReadOnlyList<string> Tags,
    IReadOnlyList<RecipeStepDto> Steps)
{
    public static RecipeDto From(Recipe recipe) => new(
        recipe.Id,
        recipe.Title,
        recipe.Description,
        recipe.Tags.Select(t => t.Name).ToList(),
        recipe.Steps
            .OrderBy(s => s.Order)
            .Select(s => new RecipeStepDto(s.Order, s.Text, s.Command is null ? null : CommandDto.From(s.Command)))
            .ToList());
}

// Command är null när steget inte är ett kommando
public record RecipeStepDto(int Order, string Text, CommandDto? Command);
