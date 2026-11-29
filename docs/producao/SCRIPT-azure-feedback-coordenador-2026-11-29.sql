-- CodeRyse - migration pendente no Azure SQL (item 1 da auditoria de 28/11: avaliacao do coordenador)
-- Gerado em 29/11/2026 com: dotnet ef migrations script 20261127112256_AdicionarModeloCursoOriginalEmCurso --idempotent
-- Producao esta em 20261127112256_AdicionarModeloCursoOriginalEmCurso (deploy de 27/11).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- So CRIA a tabela nova FeedbacksCurso (nenhuma tabela existente e alterada).
-- Ordem: 1) aplicar este script no banco do Azure; 2) logo em seguida disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129035212_AdicionarFeedbacksCurso'
)
BEGIN
    CREATE TABLE [FeedbacksCurso] (
        [Id] int NOT NULL IDENTITY,
        [CursoId] int NOT NULL,
        [AutorId] int NOT NULL,
        [Momento] int NOT NULL,
        [Nota] decimal(4,2) NULL,
        [PontosPositivos] nvarchar(2000) NULL,
        [PontosMelhoria] nvarchar(2000) NULL,
        [Observacoes] nvarchar(2000) NULL,
        [MotivoDevolucao] nvarchar(2000) NULL,
        [CriadoEm] datetime2 NOT NULL,
        [AtualizadoEm] datetime2 NULL,
        CONSTRAINT [PK_FeedbacksCurso] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_FeedbacksCurso_Nota] CHECK ([Nota] IS NULL OR ([Nota] >= 0 AND [Nota] <= 10)),
        CONSTRAINT [FK_FeedbacksCurso_Cursos_CursoId] FOREIGN KEY ([CursoId]) REFERENCES [Cursos] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_FeedbacksCurso_Usuarios_AutorId] FOREIGN KEY ([AutorId]) REFERENCES [Usuarios] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129035212_AdicionarFeedbacksCurso'
)
BEGIN
    CREATE INDEX [IX_FeedbacksCurso_AutorId] ON [FeedbacksCurso] ([AutorId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129035212_AdicionarFeedbacksCurso'
)
BEGIN
    CREATE INDEX [IX_FeedbacksCurso_CursoId] ON [FeedbacksCurso] ([CursoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261129035212_AdicionarFeedbacksCurso'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261129035212_AdicionarFeedbacksCurso', N'10.0.5');
END;

COMMIT;
GO

