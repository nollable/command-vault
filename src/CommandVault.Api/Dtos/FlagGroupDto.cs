using CommandVault.Infrastructure.StarterPack;

namespace CommandVault.Api.Dtos;

public record FlagGroupDto(
    TechnologyDto Technology,
    string Command,
    IReadOnlyList<FlagDto> Flags,
    IReadOnlyList<FlagCombinationDto> Combinations)
{
    public static FlagGroupDto From(StarterTechnology technology, StarterFlagGroup group) => new(
        new TechnologyDto(technology.Name, technology.Color),
        group.Command,
        group.Flags.Select(f => new FlagDto(f.Flag, f.Long, f.Meaning)).ToList(),
        (group.Combinations ?? []).Select(c => new FlagCombinationDto(c.Flags, c.Meaning, c.Template)).ToList());
}

public record FlagDto(string Flag, string? Long, string Meaning);

public record FlagCombinationDto(string Flags, string Meaning, string Template);
