-- CodeRyse - migration pendente no Azure SQL (Home publica: destaque do curso pelo Admin, 01/12)
-- Gerado em 01/12/2026 com: dotnet ef migrations script 20261201123843_MarcarCursosPublicadosAntigosComoConcluidos 20261201131530_AdicionarDestaqueEmCurso --idempotent
-- Pre-requisito: SCRIPT-azure-cursos-antigos-concluidos-2026-12-01.sql ja aplicado (usuario confirmou em 01/12).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: adiciona as colunas Cursos.EmDestaque (bit, padrao 0) e Cursos.DestaqueEm (datetime2, nula). Nenhum curso comeca destacado.
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201131530_AdicionarDestaqueEmCurso'
)
BEGIN
    ALTER TABLE [Cursos] ADD [DestaqueEm] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201131530_AdicionarDestaqueEmCurso'
)
BEGIN
    ALTER TABLE [Cursos] ADD [EmDestaque] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201131530_AdicionarDestaqueEmCurso'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201131530_AdicionarDestaqueEmCurso', N'10.0.5');
END;

COMMIT;
GO

