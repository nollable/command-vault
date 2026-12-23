using System.ComponentModel.DataAnnotations;

namespace CommandVault.Api.Dtos;

// [ApiController] svarar 400 av sig själv om något av kraven inte är uppfyllt
public record CreateCommandDto(
    [Required, StringLength(200)] string Title,
    [Required, StringLength(50)] string Technology,
    // Används bara om tekniken är ny. Formatet kontrolleras eftersom färgen hamnar i sidans CSS.
    [RegularExpression("^#[0-9a-fA-F]{6}$")] string? Color,
    [Required, StringLength(2000)] string Template,
    [StringLength(500)] string? WhenToUse,
    [StringLength(500)] string? Warning,
    [MaxLength(20)] IReadOnlyList<string>? Tags);
