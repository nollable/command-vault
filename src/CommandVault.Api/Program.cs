using CommandVault.Infrastructure;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Vault")
    ?? throw new InvalidOperationException("Connection string 'Vault' saknas.");

builder.Services.AddDbContext<VaultContext>(options => options.UseSqlite(connectionString));
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();

var app = builder.Build();

// Skapar databasen första gången och uppdaterar tabellerna vid en ny version.
// Det är säkert så länge bara en instans av API:et körs.
using (var scope = app.Services.CreateScope())
{
    await scope.ServiceProvider.GetRequiredService<VaultContext>().Database.MigrateAsync();
}

app.UseExceptionHandler();
app.UseStatusCodePages();

app.MapControllers();
app.MapHealthChecks("/health");

app.Run();
