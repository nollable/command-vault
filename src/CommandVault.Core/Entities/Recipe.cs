namespace CommandVault.Core.Entities;

// Flera steg i ordning, till exempel "Spara och skicka upp dina ändringar". Heter "Flöde" på sidan.
public class Recipe
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }

    public ICollection<Tag> Tags { get; set; } = new List<Tag>();
    public ICollection<RecipeStep> Steps { get; set; } = new List<RecipeStep>();
}
