namespace CommandVault.Core.Entities;

// Ligger i databasen i stället för i en enum, så att nya tekniker kan läggas till utan ny kod
public class Technology
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Color { get; set; }
    public string? Icon { get; set; }

    public ICollection<Command> Commands { get; set; } = new List<Command>();
}
