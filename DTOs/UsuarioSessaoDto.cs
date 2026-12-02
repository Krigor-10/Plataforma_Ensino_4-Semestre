namespace PlataformaEnsino.API.DTOs;

public class UsuarioSessaoDto
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Cpf { get; set; } = string.Empty;
    public string TipoUsuario { get; set; } = string.Empty;

    /// <summary>
    /// true quando a pessoa ainda nao aceitou a versao vigente dos Termos e da
    /// Politica de Privacidade: o site e o app abrem a janela obrigatoria de
    /// aceite antes do painel (POST /Auth/aceitar-termos).
    /// </summary>
    public bool TermosPendentes { get; set; }

    public string TermosVersaoVigente { get; set; } = string.Empty;
}
