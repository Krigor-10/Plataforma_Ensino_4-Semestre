using PlataformaEnsino.API.DTOs;

namespace PlataformaEnsino.API.Interfaces;

/// <summary>
/// Tentativa extra paga (30/11): o aluno reprovado (Prova/Exercicio com todas
/// as tentativas usadas e melhor nota abaixo de 7,0) compra ate 2 tentativas
/// a mais por avaliacao, pelo preco unico que o Admin define.
/// </summary>
public interface ITentativaExtraService
{
    Task<PrecoTentativaExtraDto> ObterPrecoAsync();
    Task<PrecoTentativaExtraDto> AtualizarPrecoAsync(decimal preco);
    Task<TentativaExtraCompradaResponseDto> ComprarAsync(int avaliacaoId, int alunoId);
}
