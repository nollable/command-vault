namespace CommandVault.Core.Entities;

// Ord man kan tänkas söka på, till exempel "ångra" eller "undo"
public class Tag
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;

    public ICollection<HowTo> HowTos { get; set; } = new List<HowTo>();
    public ICollection<Recipe> Recipes { get; set; } = new List<Recipe>();
}
