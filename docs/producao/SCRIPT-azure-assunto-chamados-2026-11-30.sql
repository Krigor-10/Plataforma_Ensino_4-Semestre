-- CodeRyse - migration pendente no Azure SQL (chamados: assunto escolhido pelo aluno + Encaminhar, 30/11)
-- Gerado em 30/11/2026 com: dotnet ef migrations script 20261130225301_AdicionarVersoesFeedbackCurso 20261201010126_AdicionarAssuntoChamadoSuporte --idempotent
-- Pre-requisito: SCRIPT-azure-versoes-avaliacoes-curso-2026-11-30.sql ja aplicado (usuario confirmou em 30/11).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: adiciona a coluna ChamadosSuporte.Assunto (int, padrao 0 = Outro). Chamados antigos ficam como Outro.
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010126_AdicionarAssuntoChamadoSuporte'
)
BEGIN
    ALTER TABLE [ChamadosSuporte] ADD [Assunto] int NOT NULL DEFAULT 0;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201010126_AdicionarAssuntoChamadoSuporte'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201010126_AdicionarAssuntoChamadoSuporte', N'10.0.5');
END;

COMMIT;
GO

