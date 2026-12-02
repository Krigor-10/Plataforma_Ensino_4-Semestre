-- CodeRyse - migration pendente no Azure SQL (Termos de Uso e Politica de Privacidade: aceite, 02/12)
-- Gerado em 02/12/2026 com: dotnet ef migrations script 20261201131530_AdicionarDestaqueEmCurso 20261202192159_AdicionarAceiteTermosEmUsuario --idempotent
-- Pre-requisito: SCRIPT-azure-destaque-home-2026-12-01.sql ja aplicado.
-- Idempotente: so roda se a migration ainda nao estiver em __EFMigrationsHistory; pode rodar de novo sem efeito.
-- O que faz: adiciona as colunas Usuarios.TermosAceitosEm (datetime2, nula) e Usuarios.TermosVersaoAceita (nvarchar(20), nula).
-- Todos os usuarios que ja existem comecam sem aceite: no proximo acesso veem a janela obrigatoria "Termos de Uso e Politica de Privacidade".
-- Nenhum dado existente e apagado ou alterado.
-- Ordem: 1) aplicar este script no banco do Azure; 2) depois disparar o deploy do codigo (push).
BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202192159_AdicionarAceiteTermosEmUsuario'
)
BEGIN
    ALTER TABLE [Usuarios] ADD [TermosAceitosEm] datetime2 NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202192159_AdicionarAceiteTermosEmUsuario'
)
BEGIN
    ALTER TABLE [Usuarios] ADD [TermosVersaoAceita] nvarchar(20) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202192159_AdicionarAceiteTermosEmUsuario'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202192159_AdicionarAceiteTermosEmUsuario', N'10.0.5');
END;

COMMIT;
GO


