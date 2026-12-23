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

        var howTos = BuildHowTos(ReadFiles());
        context.HowTos.AddRange(howTos);
        context.Recipes.AddRange(BuildRecipes(ReadFlows(), howTos));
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

    public static IReadOnlyList<Recipe> BuildRecipes(IEnumerable<StarterFlow> flows, IReadOnlyList<HowTo> howTos)
    {
        var commands = howTos.SelectMany(h => h.Commands).ToDictionary(c => (c.Technology.Name, c.Template));

        // Taggar som redan finns återanvänds, eftersom ett taggnamn bara får finnas en gång i databasen
        var tags = howTos.SelectMany(h => h.Tags).Distinct()
            .ToDictionary(t => t.Name, StringComparer.OrdinalIgnoreCase);

        return flows.Select(flow => new Recipe
        {
            Title = flow.Title,
            Description = flow.Description,
            Tags = flow.Tags.Select(GetTag).Distinct().ToList(),
            Steps = flow.Steps.Select((step, index) => new RecipeStep
            {
                Order = index + 1,
                Text = step.Text,
                Command = step.Command is null ? null : FindCommand(step.Command, flow.Title)
            }).ToList()
        }).ToList();

        Tag GetTag(string name)
        {
            if (!tags.TryGetValue(name, out var tag))
                tags[name] = tag = new Tag { Name = name };
            return tag;
        }

        Command FindCommand(StarterCommandReference reference, string title)
            => commands.TryGetValue((reference.Technology, reference.Template), out var command)
                ? command
                : throw new InvalidOperationException(
                    $"Fel i flödet \"{title}\": {reference.Technology} har inget kommando \"{reference.Template}\".");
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
        => ResourceNames().Where(n => n.Contains(".StarterPack.Data.")).Order().Select(Read<StarterFile>);

    public static List<StarterFlow> ReadFlows()
        => Read<List<StarterFlow>>(ResourceNames().Single(n => n.EndsWith(".StarterPack.flows.json")));

    private static string[] ResourceNames() => typeof(StarterPackLoader).Assembly.GetManifestResourceNames();

    private static T Read<T>(string name)
    {
        using var stream = typeof(StarterPackLoader).Assembly.GetManifestResourceStream(name)!;
        return JsonSerializer.Deserialize<T>(stream, JsonOptions)
            ?? throw new InvalidOperationException($"Startpaketets fil {name} är tom.");
    }
}
