using System.Text.Json;
using CommandVault.Core.Entities;
using CommandVault.Core.Rules;
using Microsoft.EntityFrameworkCore;

namespace CommandVault.Infrastructure.StarterPack;

public class StarterPackLoader(VaultContext context)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true
    };

    // Läser bara in paketet i en tom databas, så att dina egna ändringar aldrig skrivs över
    public async Task LoadIfEmptyAsync(CancellationToken cancellationToken = default)
    {
        if (await context.HowTos.AnyAsync(cancellationToken) || await context.Technologies.AnyAsync(cancellationToken))
            return;

        context.HowTos.AddRange(BuildHowTos(ReadFiles()));
        await context.SaveChangesAsync(cancellationToken);
    }

    public static IReadOnlyList<HowTo> BuildHowTos(IEnumerable<StarterFile> files)
    {
        var howTos = new Dictionary<string, HowTo>(StringComparer.OrdinalIgnoreCase);
        var tags = new Dictionary<string, Tag>(StringComparer.OrdinalIgnoreCase);

        foreach (var file in files)
        {
            var technology = new Technology
            {
                Name = file.Technology.Name,
                Color = file.Technology.Color,
                Icon = file.Technology.Icon
            };

            foreach (var item in file.HowTos)
            {
                // Samma titel i två filer blir en uppgift, till exempel "Lista filer" i Bash och PowerShell
                if (!howTos.TryGetValue(item.Title, out var howTo))
                    howTos[item.Title] = howTo = new HowTo { Title = item.Title };

                foreach (var name in item.Tags)
                {
                    if (!tags.TryGetValue(name, out var tag))
                        tags[name] = tag = new Tag { Name = name };

                    if (!howTo.Tags.Contains(tag))
                        howTo.Tags.Add(tag);
                }

                foreach (var command in item.Commands)
                    howTo.Commands.Add(BuildCommand(command, technology, item.Title));
            }
        }

        return howTos.Values.ToList();
    }

    private static Command BuildCommand(StarterCommand item, Technology technology, string title)
    {
        var parameters = item.Parameters ?? [];

        var errors = CommandTemplate.Validate(item.Template, parameters.Keys);
        if (errors.Count > 0)
            throw new InvalidOperationException(
                $"Fel i startpaketet, {technology.Name}, \"{title}\": {string.Join(" ", errors)}");

        return new Command
        {
            Technology = technology,
            Template = item.Template,
            WhenToUse = item.WhenToUse,
            Warning = item.Warning,
            Parameters = parameters
                .Select(p => new Parameter { Name = p.Key, DefaultValue = p.Value })
                .ToList()
        };
    }

    // JSON-filerna ligger inbäddade i DLL:en, så de följer alltid med och kan inte tappas bort
    public static IEnumerable<StarterFile> ReadFiles()
    {
        var assembly = typeof(StarterPackLoader).Assembly;

        foreach (var name in assembly.GetManifestResourceNames().Where(n => n.EndsWith(".json")).Order())
        {
            using var stream = assembly.GetManifestResourceStream(name)!;
            yield return JsonSerializer.Deserialize<StarterFile>(stream, JsonOptions)
                ?? throw new InvalidOperationException($"Startpaketets fil {name} är tom.");
        }
    }
}
