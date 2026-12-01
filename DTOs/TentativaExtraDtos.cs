namespace PlataformaEnsino.API.DTOs;

// Tentativa extra paga (30/11).
public class PrecoTentativaExtraDto
{
    public decimal Preco { get; set; }
    public int MaximoPorAvaliacao { get; set; }
}

public class AtualizarPrecoTentativaExtraDto
{
    public decimal Preco { get; set; }
}

public class ComprarTentativaExtraDto
{
    public int AvaliacaoId { get; set; }
}

public class TentativaExtraCompradaResponseDto
{
    public int Id { get; set; }
    public int AvaliacaoId { get; set; }
    public int Numero { get; set; }
    public decimal Valor { get; set; }
    public DateTime CompradaEm { get; set; }
    public int TentativasExtrasCompradas { get; set; }
    public int TentativasRestantes { get; set; }
}
