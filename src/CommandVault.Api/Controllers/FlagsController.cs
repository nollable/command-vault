using CommandVault.Api.Dtos;
using CommandVault.Infrastructure.StarterPack;
using Microsoft.AspNetCore.Mvc;

namespace CommandVault.Api.Controllers;

[ApiController]
[Route("api/flags")]
public class FlagsController : ControllerBase
{
    // Läses direkt från filerna och inte från databasen, eftersom ingen kan ändra dem på sidan.
    // Filerna är inbäddade i DLL:en, så det räcker att läsa dem en gång.
    private static readonly Lazy<IReadOnlyList<FlagGroupDto>> Groups = new(() =>
        StarterPackLoader.ReadFiles()
            .SelectMany(file => (file.FlagGroups ?? []).Select(group => FlagGroupDto.From(file.Technology, group)))
            .ToList());

    // GET: api/flags
    [HttpGet]
    public IReadOnlyList<FlagGroupDto> GetAll() => Groups.Value;
}
