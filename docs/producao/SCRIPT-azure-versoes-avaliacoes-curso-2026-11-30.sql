-- CodeRyse - migration pendente no Azure SQL (pendencia 18 de 30/11: historico de versoes das avaliacoes do coordenador)
-- Gerado em 30/11/2026 com: dotnet ef migrations script 20261130125856_AdicionarAssistenteVisitante 20261130225301_AdicionarVersoesFeedbackCurso --idempotent
-- Pre-requisito: SCRIPT-azure-assistente-visitante-2026-11-30.sql ja aplicado (usuario confirmou em 30/11).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: cria a tabela nova FeedbacksCursoVersoes (versoes anteriores de cada avaliacao editada).
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130225301_AdicionarVersoesFeedbackCurso'
)
BEGIN
    CREATE TABLE [FeedbacksCursoVersoes] (
        [Id] int NOT NULL IDENTITY,
        [FeedbackCursoId] int NOT NULL,
        [Nota] decimal(4,2) NULL,
        [PontosPositivos] nvarchar(2000) NULL,
        [PontosMelhoria] nvarchar(2000) NULL,
        [Observacoes] nvarchar(2000) NULL,
        [MotivoDevolucao] nvarchar(2000) NULL,
        [ValidaDesde] datetime2 NOT NULL,
        [SubstituidaEm] datetime2 NOT NULL,
        CONSTRAINT [PK_FeedbacksCursoVersoes] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_FeedbacksCursoVersoes_FeedbacksCurso_FeedbackCursoId] FOREIGN KEY ([FeedbackCursoId]) REFERENCES [FeedbacksCurso] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130225301_AdicionarVersoesFeedbackCurso'
)
BEGIN
    CREATE INDEX [IX_FeedbacksCursoVersoes_FeedbackCursoId] ON [FeedbacksCursoVersoes] ([FeedbackCursoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130225301_AdicionarVersoesFeedbackCurso'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130225301_AdicionarVersoesFeedbackCurso', N'10.0.5');
END;

COMMIT;
GO

