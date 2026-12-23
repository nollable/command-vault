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
            .Select(s => new RecipeStepDto(s.Order, s.Text, s.Command is null ? null : ToDto(s.Command)))
            .ToList());

    private static CommandDto ToDto(Command command) => new(
        command.Id,
        new TechnologyDto(command.Technology.Name, command.Technology.Color),
        command.Template,
        command.WhenToUse,
        command.Warning,
        command.CopyCount,
        command.Parameters.Select(p => new ParameterDto(p.Name, p.DefaultValue)).ToList());
}

// Command är null när steget inte är ett kommando
public record RecipeStepDto(int Order, string Text, CommandDto? Command);
