namespace CommandVault.Core.Entities;

// Flera kommandon i ordning, till exempel "Sätt upp en SSH-nyckel"
public class Recipe
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;

    public ICollection<RecipeStep> Steps { get; set; } = new List<RecipeStep>();
}
