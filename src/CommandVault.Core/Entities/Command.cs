namespace CommandVault.Core.Entities;

public class Command
{
    public int Id { get; set; }

    // Kommandot med fält att fylla i, till exempel "docker logs -f {{container}}"
    public string Template { get; set; } = string.Empty;

    // När man väljer just det här kommandot framför de andra i samma HowTo
    public string? WhenToUse { get; set; }

    // Ifylld om kommandot är farligt. Texten förklarar vad som kan gå fel.
    public string? Warning { get; set; }

    // True för det du har lagt in själv. Bara sådana kommandon går att ta bort.
    public bool IsOwn { get; set; }

    public int CopyCount { get; set; }

    public int HowToId { get; set; }
    public HowTo HowTo { get; set; } = null!;

    public int TechnologyId { get; set; }
    public Technology Technology { get; set; } = null!;

    public ICollection<Parameter> Parameters { get; set; } = new List<Parameter>();
}
