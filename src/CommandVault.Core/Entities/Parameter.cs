namespace CommandVault.Core.Entities;

// Ett fält att fylla i. Name ska matcha {{name}} i kommandots Template.
public class Parameter
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? DefaultValue { get; set; }

    public int CommandId { get; set; }
    public Command Command { get; set; } = null!;
}
