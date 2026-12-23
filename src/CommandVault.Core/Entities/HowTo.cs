namespace CommandVault.Core.Entities;

// Uppgiften: vad man vill göra, till exempel "Ångra senaste commit".
// Hur man gör det ligger i Commands, och det kan finnas flera sätt.
public class HowTo
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }

    public ICollection<Command> Commands { get; set; } = new List<Command>();
    public ICollection<Tag> Tags { get; set; } = new List<Tag>();
    public ICollection<Note> Notes { get; set; } = new List<Note>();
}
