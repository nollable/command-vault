namespace CommandVault.Core.Entities;

public class Note
{
    public int Id { get; set; }
    public string Text { get; set; } = string.Empty;

    // Privat som standard, eftersom anteckningar lätt får med IP-adresser och servernamn
    public bool IsPrivate { get; set; } = true;

    public int HowToId { get; set; }
    public HowTo HowTo { get; set; } = null!;
}
