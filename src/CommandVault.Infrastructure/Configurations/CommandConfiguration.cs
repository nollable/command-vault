using CommandVault.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CommandVault.Infrastructure.Configurations;

public class CommandConfiguration : IEntityTypeConfiguration<Command>
{
    public void Configure(EntityTypeBuilder<Command> builder)
    {
        // En teknik som används av kommandon går inte att ta bort av misstag
        builder.HasOne(c => c.Technology)
            .WithMany(t => t.Commands)
            .HasForeignKey(c => c.TechnologyId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
