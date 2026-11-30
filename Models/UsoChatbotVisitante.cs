namespace PlataformaEnsino.API.Models;

// Uma resposta do Assistente CodeRyse para um visitante (Home, Entrar e
// Cadastro, sem login - pendencia 14 de 30/11). Guarda so o necessario para
// o teto de gasto do mes (somado ao dos alunos) e o teto diario de respostas
// para visitantes: nada do texto nem do IP de quem perguntou (LGPD).
public class UsoChatbotVisitante
{
    public int Id { get; set; }

    public DateTime CriadoEm { get; private set; } = DateTime.UtcNow;

    public int TokensEntrada { get; private set; }

    public int TokensSaida { get; private set; }

    public int TokensCacheLeitura { get; private set; }

    public int TokensCacheEscrita { get; private set; }

    public decimal CustoUsd { get; private set; }

    public bool SemResposta { get; private set; }

    public static UsoChatbotVisitante Registrar(
        int tokensEntrada,
        int tokensSaida,
        int tokensCacheLeitura,
        int tokensCacheEscrita,
        decimal custoUsd,
        bool semResposta)
    {
        return new UsoChatbotVisitante
        {
            TokensEntrada = tokensEntrada,
            TokensSaida = tokensSaida,
            TokensCacheLeitura = tokensCacheLeitura,
            TokensCacheEscrita = tokensCacheEscrita,
            CustoUsd = custoUsd,
            SemResposta = semResposta
        };
    }
}
