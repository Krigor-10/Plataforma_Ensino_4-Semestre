using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sistema_Academico_Integrado.Migrations
{
    /// <summary>
    /// Auditoria de 01/12 (item 2, decisao do usuario): as migrations
    /// AdicionarPublicadoParaVendaEmEmCurso (12/11, todo Pago) e
    /// MarcarGratuitosAtuaisComoPublicados (27/11) marcaram cursos como
    /// publicados sem a marca de concluido pelo professor nem de encerrado.
    /// Com a regra nova ("Fora de venda" continua travado), esses cursos
    /// precisam da marca de concluido para o Admin (Pago) ou o coordenador
    /// (Gratuito) conseguirem devolve-los ao professor. So dados - a estrutura
    /// nao muda. ConcluidoPeloProfessorId fica nulo (nao se sabe quem montou).
    /// </summary>
    public partial class MarcarCursosPublicadosAntigosComoConcluidos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
UPDATE Cursos
SET ConcluidoPeloProfessorEm = COALESCE(PublicadoParaVendaEm, RetiradoDaVendaEm, SYSUTCDATETIME())
WHERE ConcluidoPeloProfessorEm IS NULL
  AND EncerradoEm IS NULL
  AND (PublicadoParaVendaEm IS NOT NULL OR RetiradoDaVendaEm IS NOT NULL);");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Sem volta automatica: depois de aplicada nao da para separar
            // estes cursos dos que o professor concluiu de verdade.
        }
    }
}
