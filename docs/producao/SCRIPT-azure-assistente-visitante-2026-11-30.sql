-- CodeRyse - migration pendente no Azure SQL (pendencia 14 de 30/11: assistente do visitante na Home, Entrar e Cadastro)
-- Gerado em 30/11/2026 com: dotnet ef migrations script 20261129035212_AdicionarFeedbacksCurso --idempotent
-- Producao esta em 20261129035212_AdicionarFeedbacksCurso (script de 29/11 aplicado + deploy dc442d2).
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: 1) coluna nova AtivoNaPaginaInicial em ConfiguracaoChatbot (a linha que ja existe fica LIGADA = 1);
--            2) tabela nova UsosChatbotVisitante (so contagem, tokens e custo; nenhum texto nem IP).
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) logo em seguida disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125856_AdicionarAssistenteVisitante'
)
BEGIN
    ALTER TABLE [ConfiguracaoChatbot] ADD [AtivoNaPaginaInicial] bit NOT NULL DEFAULT CAST(1 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125856_AdicionarAssistenteVisitante'
)
BEGIN
    CREATE TABLE [UsosChatbotVisitante] (
        [Id] int NOT NULL IDENTITY,
        [CriadoEm] datetime2 NOT NULL,
        [TokensEntrada] int NOT NULL,
        [TokensSaida] int NOT NULL,
        [TokensCacheLeitura] int NOT NULL,
        [TokensCacheEscrita] int NOT NULL,
        [CustoUsd] decimal(10,6) NOT NULL,
        [SemResposta] bit NOT NULL,
        CONSTRAINT [PK_UsosChatbotVisitante] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125856_AdicionarAssistenteVisitante'
)
BEGIN
    CREATE INDEX [IX_UsosChatbotVisitante_CriadoEm] ON [UsosChatbotVisitante] ([CriadoEm]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125856_AdicionarAssistenteVisitante'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130125856_AdicionarAssistenteVisitante', N'10.0.5');
END;

COMMIT;
GO

