using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CommandVault.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class OwnCommands : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsOwn",
                table: "Commands",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsOwn",
                table: "Commands");
        }
    }
}
