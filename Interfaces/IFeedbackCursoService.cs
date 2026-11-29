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
}
