using System.Text.Json.Serialization;

namespace CommandVault.Infrastructure.StarterPack;

// Speglar JSON-filerna i mappen Data, en fil per teknik.
// Disallow: ett felstavat fältnamn ger ett fel i stället för att tyst hoppas över.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFile(StarterTechnology Technology, List<StarterHowTo> HowTos);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterTechnology(string Name, string? Color = null, string? Icon = null);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterHowTo(string Title, List<string> Tags, List<StarterCommand> Commands);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterCommand(
    string Template,
    string? WhenToUse = null,
    string? Warning = null,
    Dictionary<string, string?>? Parameters = null);
