using CommandVault.Core.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CommandVault.Infrastructure.Configurations;

public class ParameterConfiguration : IEntityTypeConfiguration<Parameter>
{
    public void Configure(EntityTypeBuilder<Parameter> builder)
        // Samma kommando kan inte ha två parametrar med samma namn
        => builder.HasIndex(p => new { p.CommandId, p.Name }).IsUnique();
}
