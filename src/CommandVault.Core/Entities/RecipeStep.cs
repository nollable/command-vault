namespace CommandVault.Core.Entities;

// Pekar på ett befintligt kommando i stället för att kopiera texten.
// Rättas kommandot blir det rätt i alla recept.
public class RecipeStep
{
    public int Id { get; set; }
    public int Order { get; set; }

    // Vad steget gör och varför
    public string Text { get; set; } = string.Empty;

    public int RecipeId { get; set; }
    public Recipe Recipe { get; set; } = null!;

    // Tom när steget inte är ett kommando, till exempel "Öppna filen och välj vilken version som ska vara kvar"
    public int? CommandId { get; set; }
    public Command? Command { get; set; }
}
