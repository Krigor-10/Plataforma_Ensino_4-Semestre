-- CodeRyse - migration pendente no Azure SQL (tentativa extra paga ao reprovar, 30/11)
-- Gerado em 30/11/2026 com: dotnet ef migrations script 20261201010126_AdicionarAssuntoChamadoSuporte 20261201013942_AdicionarTentativasExtrasPagas --idempotent
-- Pre-requisito: SCRIPT-azure-assunto-chamados-2026-11-30.sql ja aplicado (usuario confirmou em 30/11).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: cria as tabelas novas ConfiguracaoComercial (preco unico da tentativa extra, definido pelo Admin; sem linha = R$ 9,90) e TentativasExtrasCompradas (compras de tentativa extra).
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    CREATE TABLE [ConfiguracaoComercial] (
        [Id] int NOT NULL IDENTITY,
        [PrecoTentativaExtra] decimal(10,2) NOT NULL,
        [AtualizadoEm] datetime2 NULL,
        CONSTRAINT [PK_ConfiguracaoComercial] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    CREATE TABLE [TentativasExtrasCompradas] (
        [Id] int NOT NULL IDENTITY,
        [MatriculaId] int NOT NULL,
        [AvaliacaoId] int NOT NULL,
        [Numero] int NOT NULL,
        [Valor] decimal(10,2) NOT NULL,
        [CompradaEm] datetime2 NOT NULL,
        CONSTRAINT [PK_TentativasExtrasCompradas] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TentativasExtrasCompradas_Avaliacoes_AvaliacaoId] FOREIGN KEY ([AvaliacaoId]) REFERENCES [Avaliacoes] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_TentativasExtrasCompradas_Matriculas_MatriculaId] FOREIGN KEY ([MatriculaId]) REFERENCES [Matriculas] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    CREATE INDEX [IX_TentativasExtrasCompradas_AvaliacaoId] ON [TentativasExtrasCompradas] ([AvaliacaoId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    CREATE INDEX [IX_TentativasExtrasCompradas_CompradaEm] ON [TentativasExtrasCompradas] ([CompradaEm]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    CREATE UNIQUE INDEX [IX_TentativasExtrasCompradas_MatriculaId_AvaliacaoId_Numero] ON [TentativasExtrasCompradas] ([MatriculaId], [AvaliacaoId], [Numero]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201013942_AdicionarTentativasExtrasPagas'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201013942_AdicionarTentativasExtrasPagas', N'10.0.5');
END;

COMMIT;
GO

