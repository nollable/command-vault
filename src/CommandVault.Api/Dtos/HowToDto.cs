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
    int CopyCount,
    IReadOnlyList<ParameterDto> Parameters);

public record TechnologyDto(string Name, string? Color);

public record ParameterDto(string Name, string? DefaultValue);
