using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sistema_Academico_Integrado.Migrations
{
    /// <inheritdoc />
    public partial class AdicionarVersoesFeedbackCurso : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "FeedbacksCursoVersoes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FeedbackCursoId = table.Column<int>(type: "int", nullable: false),
                    Nota = table.Column<decimal>(type: "decimal(4,2)", precision: 4, scale: 2, nullable: true),
                    PontosPositivos = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    PontosMelhoria = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Observacoes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    MotivoDevolucao = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    ValidaDesde = table.Column<DateTime>(type: "datetime2", nullable: false),
                    SubstituidaEm = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedbacksCursoVersoes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FeedbacksCursoVersoes_FeedbacksCurso_FeedbackCursoId",
                        column: x => x.FeedbackCursoId,
                        principalTable: "FeedbacksCurso",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_FeedbacksCursoVersoes_FeedbackCursoId",
                table: "FeedbacksCursoVersoes",
                column: "FeedbackCursoId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FeedbacksCursoVersoes");
        }
    }
}
