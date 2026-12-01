namespace PlataformaEnsino.API.Models;

// Linha unica (singleton) de configuracao comercial da plataforma (30/11).
// Por enquanto so o preco da tentativa extra, unico pra plataforma toda e
// definido pelo Admin (decisao do usuario). Ver TentativaExtraService.
public class ConfiguracaoComercial
{
    public const decimal PrecoTentativaExtraPadrao = 9.90m;
    public const decimal PrecoTentativaExtraMaximo = 999.99m;

    public int Id { get; set; }

    public decimal PrecoTentativaExtra { get; private set; } = PrecoTentativaExtraPadrao;

    public DateTime? AtualizadoEm { get; private set; }

    public static ConfiguracaoComercial CriarPadrao() => new() { PrecoTentativaExtra = PrecoTentativaExtraPadrao };

    public void AtualizarPrecoTentativaExtra(decimal preco, DateTime? momento = null)
    {
        if (preco <= 0 || preco > PrecoTentativaExtraMaximo)
        {
            throw new ArgumentException("O preço da tentativa extra deve ser maior que zero e até R$ 999,99.");
        }

        PrecoTentativaExtra = decimal.Round(preco, 2, MidpointRounding.AwayFromZero);
        AtualizadoEm = momento ?? DateTime.UtcNow;
    }
}
