using CommandVault.Core.Rules;

namespace CommandVault.Tests;

public class CommandTemplateTests
{
    [Fact]
    public void GetPlaceholders_SameFieldTwice_ReturnsItOnce()
    {
        var result = CommandTemplate.GetPlaceholders("cp {{fil}} {{fil}}.bak");

        Assert.Equal(["fil"], result);
    }

    [Fact]
    public void GetPlaceholders_DockerFormatSyntax_IsNotAField()
    {
        var result = CommandTemplate.GetPlaceholders("docker ps --format '{{.Names}}'");

        Assert.Empty(result);
    }

    [Fact]
    public void Validate_FieldsMatchParameters_ReturnsNoErrors()
    {
        var errors = CommandTemplate.Validate(
            "docker logs -f --tail {{rader}} {{container}}", ["rader", "container"]);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_FieldWithoutParameter_ReturnsError()
    {
        var errors = CommandTemplate.Validate("docker logs {{container}}", []);

        Assert.Contains("'container'", Assert.Single(errors));
    }

    [Fact]
    public void Validate_ParameterNotInTemplate_ReturnsError()
    {
        var errors = CommandTemplate.Validate("git status", ["branch"]);

        Assert.Contains("'branch'", Assert.Single(errors));
    }

    [Fact]
    public void Validate_SameParameterTwice_ReturnsError()
    {
        var errors = CommandTemplate.Validate("docker logs {{container}}", ["container", "container"]);

        Assert.Contains("'container'", Assert.Single(errors));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Validate_EmptyTemplate_ReturnsError(string template)
    {
        Assert.Single(CommandTemplate.Validate(template, []));
    }
}
