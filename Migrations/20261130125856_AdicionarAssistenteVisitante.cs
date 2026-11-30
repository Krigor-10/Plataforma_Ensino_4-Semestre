using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sistema_Academico_Integrado.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarAssistenteVisitante : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "AtivoNaPaginaInicial",
                table: "ConfiguracaoChatbot",
                type: "bit",
                nullable: false,
                // A linha que ja existe fica com o assistente da Home ligado
                // (decisao de 30/11: o Admin desliga em Configuracoes).
                defaultValue: true);

            migrationBuilder.CreateTable(
                name: "UsosChatbotVisitante",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CriadoEm = table.Column<DateTime>(type: "datetime2", nullable: false),
                    TokensEntrada = table.Column<int>(type: "int", nullable: false),
                    TokensSaida = table.Column<int>(type: "int", nullable: false),
                    TokensCacheLeitura = table.Column<int>(type: "int", nullable: false),
                    TokensCacheEscrita = table.Column<int>(type: "int", nullable: false),
                    CustoUsd = table.Column<decimal>(type: "decimal(10,6)", precision: 10, scale: 6, nullable: false),
                    SemResposta = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UsosChatbotVisitante", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UsosChatbotVisitante_CriadoEm",
                table: "UsosChatbotVisitante",
                column: "CriadoEm");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UsosChatbotVisitante");

            migrationBuilder.DropColumn(
                name: "AtivoNaPaginaInicial",
                table: "ConfiguracaoChatbot");
        }
    }
}
