using CommandVault.Api.Dtos;
using CommandVault.Core.Entities;
using CommandVault.Core.Rules;
using CommandVault.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CommandVault.Api.Controllers;

[ApiController]
[Route("api/commands")]
public class CommandsController(VaultContext context) : ControllerBase
{
    // POST: api/commands
    // Uppgiften, tekniken och taggarna skapas om de inte redan finns
    [HttpPost]
    public async Task<ActionResult<CommandDto>> Create(CreateCommandDto dto, CancellationToken cancellationToken)
    {
        var template = dto.Template.Trim();
        var technology = await FindOrCreateTechnologyAsync(dto, cancellationToken);

        var existing = await context.Commands
            .Include(c => c.HowTo)
            .FirstOrDefaultAsync(c => c.TechnologyId == technology.Id && c.Template == template, cancellationToken);
        if (existing is not null)
            return Problem($"Kommandot finns redan under \"{existing.HowTo.Title}\".", statusCode: StatusCodes.Status409Conflict);

        var command = new Command
        {
            Technology = technology,
            Template = template,
            WhenToUse = TrimToNull(dto.WhenToUse),
            Warning = TrimToNull(dto.Warning),
            IsOwn = true,
            // Fälten läses ur mallen, så de kan inte bli fel
            Parameters = CommandTemplate.GetPlaceholders(template).Select(name => new Parameter { Name = name }).ToList()
        };

        var howTo = await FindOrCreateHowToAsync(dto.Title.Trim(), cancellationToken);
        howTo.Commands.Add(command);
        await AddTagsAsync(howTo, dto.Tags ?? [], cancellationToken);

        await context.SaveChangesAsync(cancellationToken);
        return StatusCode(StatusCodes.Status201Created, CommandDto.From(command));
    }

    // DELETE: api/commands/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
    {
        var command = await context.Commands
            .Include(c => c.HowTo.Commands)
            .Include(c => c.Technology)
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (command is null)
            return NotFound();
        if (!command.IsOwn)
            return Problem("Kommandot hör till startpaketet och kan inte tas bort.", statusCode: StatusCodes.Status409Conflict);

        // Lägger startpaketet till ett flöde med ett kommando som du redan hade används ditt
        if (await context.Recipes.AnyAsync(r => r.Steps.Any(s => s.CommandId == id), cancellationToken))
            return Problem("Kommandot används i ett flöde och kan inte tas bort.", statusCode: StatusCodes.Status409Conflict);

        // Lämna inte kvar en tom uppgift eller en teknik som inget använder
        if (command.HowTo.Commands.Count == 1)
            context.HowTos.Remove(command.HowTo);
        if (!await context.Commands.AnyAsync(c => c.TechnologyId == command.TechnologyId && c.Id != id, cancellationToken))
            context.Technologies.Remove(command.Technology);

        context.Commands.Remove(command);
        await context.SaveChangesAsync(cancellationToken);
        return NoContent();
    }

    // Namnen jämförs i C# och inte i databasen, eftersom SQLite inte vet att Å och å är samma bokstav
    private static bool SameName(string a, string b) => a.Equals(b, StringComparison.OrdinalIgnoreCase);

    private async Task<Technology> FindOrCreateTechnologyAsync(CreateCommandDto dto, CancellationToken cancellationToken)
    {
        var name = dto.Technology.Trim();
        var technologies = await context.Technologies.ToListAsync(cancellationToken);
        return technologies.FirstOrDefault(t => SameName(t.Name, name))
            ?? new Technology { Name = name, Color = dto.Color };
    }

    private async Task<HowTo> FindOrCreateHowToAsync(string title, CancellationToken cancellationToken)
    {
        var howTos = await context.HowTos.Include(h => h.Tags).ToListAsync(cancellationToken);
        var howTo = howTos.FirstOrDefault(h => SameName(h.Title, title));
        if (howTo is null)
            context.HowTos.Add(howTo = new HowTo { Title = title });
        return howTo;
    }

    private async Task AddTagsAsync(HowTo howTo, IEnumerable<string> names, CancellationToken cancellationToken)
    {
        var tags = await context.Tags.ToListAsync(cancellationToken);
        var wanted = names.Select(n => n.Trim()).Where(n => n != "").Distinct(StringComparer.OrdinalIgnoreCase);

        foreach (var name in wanted.Where(n => !howTo.Tags.Any(t => SameName(t.Name, n))).ToList())
            howTo.Tags.Add(tags.FirstOrDefault(t => SameName(t.Name, name)) ?? new Tag { Name = name });
    }

    private static string? TrimToNull(string? text) => string.IsNullOrWhiteSpace(text) ? null : text.Trim();
}
