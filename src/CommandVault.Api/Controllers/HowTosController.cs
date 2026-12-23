using CommandVault.Api.Dtos;
using CommandVault.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CommandVault.Api.Controllers;

[ApiController]
[Route("api/howtos")]
public class HowTosController(VaultContext context) : ControllerBase
{
    // GET: api/howtos
    // Skickar allt på en gång, eftersom sökningen körs i webbläsaren
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<HowToDto>>> GetAll(CancellationToken cancellationToken)
        => await context.HowTos
            .OrderBy(h => h.Title)
            .Select(h => new HowToDto(
                h.Id,
                h.Title,
                h.Description,
                h.Tags.Select(t => t.Name).ToList(),
                h.Commands.Select(c => new CommandDto(
                    c.Id,
                    new TechnologyDto(c.Technology.Name, c.Technology.Color),
                    c.Template,
                    c.WhenToUse,
                    c.Warning,
                    c.IsOwn,
                    c.CopyCount,
                    c.Parameters.Select(p => new ParameterDto(p.Name, p.DefaultValue)).ToList()
                )).ToList()))
            .AsSplitQuery()
            .ToListAsync(cancellationToken);
}
