using CommandVault.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CommandVault.Infrastructure.Configurations;

public class RecipeStepConfiguration : IEntityTypeConfiguration<RecipeStep>
{
    public void Configure(EntityTypeBuilder<RecipeStep> builder)
    {
        // Två steg i samma recept kan inte ha samma plats i ordningen
        builder.HasIndex(s => new { s.RecipeId, s.Order }).IsUnique();

        // Ett kommando som används i ett recept går inte att ta bort av misstag
        builder.HasOne(s => s.Command)
            .WithMany()
            .HasForeignKey(s => s.CommandId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
