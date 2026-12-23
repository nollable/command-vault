using CommandVault.Core.Entities;

namespace CommandVault.Api.Dtos;

// Anteckningar är inte med här med flit. De kan vara privata och får en egen endpoint senare.
public record HowToDto(
    int Id,
    string Title,
    string? Description,
    IReadOnlyList<string> Tags,
    IReadOnlyList<CommandDto> Commands);

public record CommandDto(
    int Id,
    TechnologyDto Technology,
    string Template,
    string? WhenToUse,
    string? Warning,
    bool IsOwn,
    int CopyCount,
    IReadOnlyList<ParameterDto> Parameters)
{
    public static CommandDto From(Command command) => new(
        command.Id,
        new TechnologyDto(command.Technology.Name, command.Technology.Color),
        command.Template,
        command.WhenToUse,
        command.Warning,
        command.IsOwn,
        command.CopyCount,
        command.Parameters.Select(p => new ParameterDto(p.Name, p.DefaultValue)).ToList());
}

public record TechnologyDto(string Name, string? Color);

public record ParameterDto(string Name, string? DefaultValue);
