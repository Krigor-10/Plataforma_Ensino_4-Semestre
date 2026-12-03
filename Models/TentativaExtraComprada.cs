using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace PlataformaEnsino.API.Models;

// Tentativa extra paga (30/11, docs/historico/tentativa-extra/PROPOSTA-tentativa-extra-
// paga-2026-11-30.md): quando o aluno usa todas as tentativas de uma Prova/
// Exercicio e a melhor nota fica abaixo de 7,0, ele pode comprar ate 2
// tentativas a mais. Cada compra libera UMA tentativa (soma em
// Avaliacao.TentativasPermitidas so pra esse aluno). Fica em tabela propria,
// separada de Pagamentos (que decide o acesso ao curso). Pagamento simulado,
// igual a compra de curso.
public class TentativaExtraComprada
{
    public const int MaximoPorAvaliacao = 2;

    public int Id { get; set; }

    public int MatriculaId { get; set; }

    public int AvaliacaoId { get; set; }

    // 1 ou 2 - com o indice unico (MatriculaId, AvaliacaoId, Numero) segura
    // compra duplicada por clique duplo.
    public int Numero { get; private set; }

    public decimal Valor { get; private set; }

    public DateTime CompradaEm { get; private set; } = DateTime.UtcNow;

    [JsonIgnore]
    [ValidateNever]
    public Matricula? Matricula { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Avaliacao? Avaliacao { get; set; }

    public static TentativaExtraComprada Registrar(int matriculaId, int avaliacaoId, int numero, decimal valor, DateTime? momento = null)
    {
        if (numero < 1 || numero > MaximoPorAvaliacao)
        {
            throw new InvalidOperationException($"Você já comprou as {MaximoPorAvaliacao} tentativas extras desta avaliação.");
        }

        if (valor <= 0)
        {
            throw new InvalidOperationException("O preço da tentativa extra não está configurado.");
        }

        return new TentativaExtraComprada
        {
            MatriculaId = matriculaId,
            AvaliacaoId = avaliacaoId,
            Numero = numero,
            Valor = valor,
            CompradaEm = momento ?? DateTime.UtcNow
        };
    }
}
