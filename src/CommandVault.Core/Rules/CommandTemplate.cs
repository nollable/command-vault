using System.Text.RegularExpressions;

namespace CommandVault.Core.Rules;

// Reglerna för mallar med ifyllbara fält, till exempel "docker logs -f {{container}}"
public static partial class CommandTemplate
{
    // Bara {{namn}} räknas som fält. Dockers egen syntax, till exempel {{.Names}}, lämnas i fred.
    [GeneratedRegex(@"\{\{(\w+)\}\}")]
    private static partial Regex Placeholder();

    public static IReadOnlyList<string> GetPlaceholders(string template)
        => Placeholder().Matches(template)
            .Select(m => m.Groups[1].Value)
            .Distinct()
            .ToList();

    // Returnerar en lista med fel. Tom lista betyder att mallen och parametrarna stämmer överens.
    public static IReadOnlyList<string> Validate(string template, IEnumerable<string> parameterNames)
    {
        if (string.IsNullOrWhiteSpace(template))
            return ["Mallen får inte vara tom."];

        var placeholders = GetPlaceholders(template);
        var names = parameterNames.ToList();

        var missing = placeholders.Except(names)
            .Select(p => $"Fältet '{p}' finns i mallen men saknas som parameter.");

        var unused = names.Except(placeholders)
            .Select(n => $"Parametern '{n}' används inte i mallen.");

        var duplicates = names.GroupBy(n => n)
            .Where(g => g.Count() > 1)
            .Select(g => $"Parametern '{g.Key}' finns flera gånger.");

        return missing.Concat(unused).Concat(duplicates).ToList();
    }
}
