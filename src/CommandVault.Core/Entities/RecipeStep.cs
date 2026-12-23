namespace CommandVault.Core.Entities;

// Pekar på ett befintligt kommando i stället för att kopiera texten.
// Rättas kommandot blir det rätt i alla recept.
public class RecipeStep
{
    public int Id { get; set; }
    public int Order { get; set; }

    public int RecipeId { get; set; }
    public Recipe Recipe { get; set; } = null!;

    public int CommandId { get; set; }
    public Command Command { get; set; } = null!;
}
