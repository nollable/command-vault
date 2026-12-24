using System.Text.Json.Serialization;

namespace CommandVault.Infrastructure.StarterPack;

// Speglar JSON-filerna i mappen Data, en fil per teknik.
// Disallow: ett felstavat fältnamn ger ett fel i stället för att tyst hoppas över.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFile(
    StarterTechnology Technology,
    List<StarterHowTo> HowTos,
    List<StarterFlagGroup>? FlagGroups = null);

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

// Flaggorna till ett kommando. De hör till kommandot och inte till tekniken, eftersom samma flagga
// kan betyda olika saker: -p är en port i "docker run" men föräldramappar i "mkdir".
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFlagGroup(string Command, List<StarterFlag> Flags, List<StarterFlagCombination>? Combinations = null);

// Long är samma flagga utskriven, till exempel --interactive för -i
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFlag(string Flag, string Meaning, string? Long = null);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFlagCombination(string Flags, string Meaning, string Template);

// Speglar flows.json
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterFlow(string Title, string Description, List<string> Tags, List<StarterStep> Steps);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterStep(string Text, StarterCommandReference? Command = null);

// Pekar ut ett kommando som redan finns i någon av teknikernas filer
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public record StarterCommandReference(string Technology, string Template);
