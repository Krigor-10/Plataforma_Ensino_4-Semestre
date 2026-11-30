namespace PlataformaEnsino.API.Models;

// Linha unica (singleton) de configuracao do Assistente CodeRyse - o Admin
// liga/desliga e define o teto mensal de gasto (freio de custo). Ver
// ChatbotService.VerificarDisponibilidadeAsync e o expurgo em
// ChatbotExpurgoService.
public class ConfiguracaoChatbot
{
    public int Id { get; set; }

    public bool Ativo { get; private set; } = true;

    public decimal TetoMensalUsd { get; private set; } = 20m;

    // Assistente do visitante (Home, Entrar e Cadastro, sem login - pendencia
    // 14 de 30/11): chave propria, separada da do aluno. O teto mensal e o
    // mesmo (decisao do usuario): o custo do visitante soma no mesmo mes.
    public bool AtivoNaPaginaInicial { get; private set; } = true;

    public DateTime? UltimoAvisoTetoEm { get; private set; }

    public static ConfiguracaoChatbot CriarPadrao()
    {
        return new ConfiguracaoChatbot
        {
            Ativo = true,
            TetoMensalUsd = 20m,
            AtivoNaPaginaInicial = true
        };
    }

    public void Atualizar(bool ativo, decimal tetoMensalUsd, bool? ativoNaPaginaInicial = null)
    {
        if (tetoMensalUsd <= 0)
        {
            throw new ArgumentException("O teto mensal de gasto deve ser maior que zero.");
        }

        Ativo = ativo;
        TetoMensalUsd = tetoMensalUsd;
        if (ativoNaPaginaInicial.HasValue)
        {
            AtivoNaPaginaInicial = ativoNaPaginaInicial.Value;
        }
    }

    public void RegistrarAvisoTeto(DateTime? momento = null)
    {
        UltimoAvisoTetoEm = momento ?? DateTime.UtcNow;
    }
}
