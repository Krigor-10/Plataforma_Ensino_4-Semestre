namespace PlataformaEnsino.API.Common;

/// <summary>
/// Versao vigente dos Termos de Uso e da Politica de Privacidade
/// (docs/termos/RASCUNHO-termos-e-privacidade-v1.md, decisoes de 02/12/2026).
/// Quem tem <c>Usuario.TermosVersaoAceita</c> diferente desta versao ve a
/// janela obrigatoria de aceite ao entrar (site e app). Ao mudar o texto das
/// paginas /termos e /privacidade, suba esta versao junto com
/// <c>shared/termos.js</c> (VERSAO_TERMOS): todos aceitam de novo no proximo acesso.
/// </summary>
public static class TermosVigentes
{
    public const string Versao = "1.0";

    public const string MensagemAceiteObrigatorio =
        "Para concluir o cadastro, aceite os Termos de Uso e a Política de Privacidade.";
}
