-- CodeRyse - migration pendente no Azure SQL (auditoria de 01/12, item 2: fora de venda continua travado)
-- Gerado em 01/12/2026 com: dotnet ef migrations script 20261201013942_AdicionarTentativasExtrasPagas 20261201123843_MarcarCursosPublicadosAntigosComoConcluidos --idempotent
-- Pre-requisito: SCRIPT-azure-tentativas-extras-2026-11-30.sql ja aplicado.
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: SO DADOS. Marca como concluidos pelo professor (ConcluidoPeloProfessorEm) os cursos publicados ou fora de venda que nunca foram concluidos nem encerrados
--   (marcados como publicados pelas migrations de 12/11 e 27/11). Sem isso, um desses cursos retirado da venda ficaria sem caminho de volta para o professor.
-- Nao apaga nada. Sem volta automatica (nao da para separar estes cursos dos concluidos de verdade depois).
-- Para conferir antes: SELECT Id, Titulo, ModeloCurso FROM Cursos WHERE ConcluidoPeloProfessorEm IS NULL AND EncerradoEm IS NULL AND (PublicadoParaVendaEm IS NOT NULL OR RetiradoDaVendaEm IS NOT NULL);
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201123843_MarcarCursosPublicadosAntigosComoConcluidos'
)
BEGIN

    UPDATE Cursos
    SET ConcluidoPeloProfessorEm = COALESCE(PublicadoParaVendaEm, RetiradoDaVendaEm, SYSUTCDATETIME())
    WHERE ConcluidoPeloProfessorEm IS NULL
      AND EncerradoEm IS NULL
      AND (PublicadoParaVendaEm IS NOT NULL OR RetiradoDaVendaEm IS NOT NULL);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201123843_MarcarCursosPublicadosAntigosComoConcluidos'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201123843_MarcarCursosPublicadosAntigosComoConcluidos', N'10.0.5');
END;

COMMIT;
GO

