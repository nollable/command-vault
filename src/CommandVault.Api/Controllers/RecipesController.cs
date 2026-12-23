using CommandVault.Api.Dtos;
using CommandVault.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CommandVault.Api.Controllers;

[ApiController]
[Route("api/recipes")]
public class RecipesController(VaultContext context) : ControllerBase
{
    // GET: api/recipes
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<RecipeDto>>> GetAll(CancellationToken cancellationToken)
    {
        var recipes = await context.Recipes
            .AsNoTracking()
            .Include(r => r.Tags)
            .Include(r => r.Steps).ThenInclude(s => s.Command!.Technology)
            .Include(r => r.Steps).ThenInclude(s => s.Command!.Parameters)
            .AsSplitQuery()
            .OrderBy(r => r.Title)
            .ToListAsync(cancellationToken);

        return recipes.Select(RecipeDto.From).ToList();
    }
}
