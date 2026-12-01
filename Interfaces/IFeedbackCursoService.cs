using PlataformaEnsino.API.DTOs;

namespace PlataformaEnsino.API.Interfaces;

/// <summary>
/// Leitura e edicao da avaliacao do curso pelo coordenador (item 1 da
/// auditoria de 28/11). A criacao acontece dentro do Encerrar/Devolver
/// (CursoService), na mesma gravacao da mudanca do curso.
/// </summary>
public interface IFeedbackCursoService
{
    /// <summary>
    /// Mais nova primeiro. Null quando o usuario nao pode ver: le o Admin, o
    /// coordenador do curso (ou quem escreveu alguma avaliacao dele) e os
    /// professores vinculados. Aluno nunca.
    /// </summary>
    Task<IReadOnlyList<FeedbackCursoResponseDto>?> ListarAsync(int cursoId, int usuarioId, string perfil);

    /// <summary>So o autor edita; os professores do curso sao avisados de novo.</summary>
    Task<FeedbackCursoResponseDto> AtualizarAsync(int cursoId, int feedbackId, int usuarioId, AtualizarFeedbackCursoDto dto);

    /// <summary>Auditoria de 01/12 (itens 4 e 6): nota do encerramento e aviso de devolvido/reaberto por curso do professor.</summary>
    Task<IReadOnlyList<SituacaoCoordenadorCursoDto>> ListarSituacaoParaProfessorAsync(int professorId);
}
