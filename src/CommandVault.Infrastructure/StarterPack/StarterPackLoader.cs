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

    // Körs varje gång API:et startar. Gör databasen lik paketet, men rör inte kommandon du har lagt in själv.
    public Task SyncAsync(CancellationToken cancellationToken = default)
        => SyncAsync(ReadFiles(), ReadFlows(), cancellationToken);

    public async Task SyncAsync(
        IEnumerable<StarterFile> files, IEnumerable<StarterFlow> flows, CancellationToken cancellationToken = default)
    {
        var wantedHowTos = BuildHowTos(files);

        var howTos = await context.HowTos
            .Include(h => h.Tags)
            .Include(h => h.Commands).ThenInclude(c => c.Parameters)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
        var technologies = await context.Technologies.ToListAsync(cancellationToken);
        var tags = await context.Tags.ToListAsync(cancellationToken);
        var commands = howTos.SelectMany(h => h.Commands).ToDictionary(c => (c.Technology, c.Template));
        var outdated = commands.Values.Where(c => !c.IsOwn).ToHashSet();

        // Allt eller inget: går något fel ligger databasen kvar som den var
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        foreach (var wantedHowTo in wantedHowTos)
        {
            var howTo = howTos.Find(h => SameName(h.Title, wantedHowTo.Title));
            if (howTo is null)
            {
                howTo = new HowTo { Title = wantedHowTo.Title };
                howTos.Add(howTo);
                context.HowTos.Add(howTo);
            }

            foreach (var tag in wantedHowTo.Tags.Select(t => FindOrAddTag(t.Name)).Except(howTo.Tags).ToList())
                howTo.Tags.Add(tag);

            foreach (var wanted in wantedHowTo.Commands)
            {
                var technology = FindOrAddTechnology(wanted.Technology);
                if (!commands.TryGetValue((technology, wanted.Template), out var command))
                {
                    wanted.Technology = technology;
                    howTo.Commands.Add(wanted);
                    commands[(technology, wanted.Template)] = wanted;
                }
                else if (!command.IsOwn)
                {
                    Update(command, wanted, howTo);
                    outdated.Remove(command);
                }
            }
        }

        // Flödena kommer alltid från paketet, så de byts ut helt
        context.Recipes.RemoveRange(await context.Recipes.Include(r => r.Steps).ToListAsync(cancellationToken));
        foreach (var recipe in BuildRecipes(flows, commands.Values.Except(outdated)))
        {
            recipe.Tags = recipe.Tags.Select(t => FindOrAddTag(t.Name)).Distinct().ToList();
            context.Recipes.Add(recipe);
        }

        context.Commands.RemoveRange(outdated);
        await context.SaveChangesAsync(cancellationToken);

        // Städa bort uppgifter och tekniker som blev tomma
        await context.HowTos.Where(h => !h.Commands.Any() && !h.Notes.Any()).ExecuteDeleteAsync(cancellationToken);
        await context.Technologies.Where(t => !t.Commands.Any()).ExecuteDeleteAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        Tag FindOrAddTag(string name)
        {
            var tag = tags.Find(t => SameName(t.Name, name));
            if (tag is null)
                tags.Add(tag = new Tag { Name = name });
            return tag;
        }

        Technology FindOrAddTechnology(Technology wanted)
        {
            var technology = technologies.Find(t => SameName(t.Name, wanted.Name));
            if (technology is null)
                technologies.Add(technology = new Technology());

            technology.Name = wanted.Name;
            technology.Color = wanted.Color;
            technology.Icon = wanted.Icon;
            return technology;
        }
    }

    // Id och CopyCount ändras inte, eftersom det fortfarande är samma kommando
    private static void Update(Command command, Command wanted, HowTo howTo)
    {
        command.HowTo = howTo;
        command.WhenToUse = wanted.WhenToUse;
        command.Warning = wanted.Warning;

        // Mallen är densamma, alltså är fälten också det. Bara förvalen kan ha ändrats.
        foreach (var parameter in command.Parameters)
            parameter.DefaultValue = wanted.Parameters.Single(p => p.Name == parameter.Name).DefaultValue;
    }

    private static bool SameName(string a, string b) => a.Equals(b, StringComparison.OrdinalIgnoreCase);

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

    public static IReadOnlyList<Recipe> BuildRecipes(IEnumerable<StarterFlow> flows, IEnumerable<Command> commands)
    {
        var commandsByName = commands.ToDictionary(c => (c.Technology.Name, c.Template));

        return flows.Select(flow => new Recipe
        {
            Title = flow.Title,
            Description = flow.Description,
            Tags = flow.Tags.Select(name => new Tag { Name = name }).ToList(),
            Steps = flow.Steps.Select((step, index) => new RecipeStep
            {
                Order = index + 1,
                Text = step.Text,
                Command = step.Command is null ? null : FindCommand(step.Command, flow.Title)
            }).ToList()
        }).ToList();

        Command FindCommand(StarterCommandReference reference, string title)
            => commandsByName.TryGetValue((reference.Technology, reference.Template), out var command)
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
