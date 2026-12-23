using CommandVault.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace CommandVault.Infrastructure;

public class VaultContext(DbContextOptions<VaultContext> options) : DbContext(options)
{
    public DbSet<HowTo> HowTos => Set<HowTo>();
    public DbSet<Command> Commands => Set<Command>();
    public DbSet<Technology> Technologies => Set<Technology>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<Note> Notes => Set<Note>();
    public DbSet<Recipe> Recipes => Set<Recipe>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
        => modelBuilder.ApplyConfigurationsFromAssembly(typeof(VaultContext).Assembly);
}
