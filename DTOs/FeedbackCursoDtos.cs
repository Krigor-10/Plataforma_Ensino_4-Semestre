using System.ComponentModel.DataAnnotations;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.DTOs;

// Auditoria de 01/12 (itens 4 e 6): resumo por curso para a grade do professor.
public class SituacaoCoordenadorCursoDto
{
    public int CursoId { get; set; }

    // Nota (0 a 10) da avaliacao de ENCERRAMENTO mais recente; null sem nota.
    public decimal? NotaEncerramento { get; set; }

    // "Devolucao" ou "Reabertura" quando o ultimo registro do curso e um
    // desses e o curso ainda esta em montagem; null quando nao ha aviso.
    public string? Aviso { get; set; }
    public string? AvisoPerfilAutor { get; set; }
    public DateTime? AvisoEm { get; set; }
    public string? AvisoMotivo { get; set; }
}

/// <summary>
/// Avaliacao do curso pelo coordenador (item 1 da auditoria de 28/11),
/// enviada junto do Encerrar e do Devolver ao professor. Opcional: com algum
/// texto preenchido, a nota (0 a 10) e obrigatoria (regra em FeedbackCurso).
/// </summary>
public class AvaliacaoCursoCoordenadorDto
{
    [Range(0, 10)]
    public decimal? Nota { get; set; }

    [StringLength(FeedbackCurso.TamanhoMaximoTexto)]
    public string? PontosPositivos { get; set; }

    [StringLength(FeedbackCurso.TamanhoMaximoTexto)]
    public string? PontosMelhoria { get; set; }

    [StringLength(FeedbackCurso.TamanhoMaximoTexto)]
    public string? Observacoes { get; set; }
}

public class EncerrarCursoDto
{
    public AvaliacaoCursoCoordenadorDto? Avaliacao { get; set; }
}

/// <summary>Edicao pelo autor; MotivoDevolucao so vale para avaliacao de devolucao.</summary>
public class AtualizarFeedbackCursoDto : AvaliacaoCursoCoordenadorDto
{
    [StringLength(FeedbackCurso.TamanhoMaximoTexto)]
    public string? MotivoDevolucao { get; set; }
}

public class FeedbackCursoResponseDto
{
    public int Id { get; set; }
    public int CursoId { get; set; }
    /// <summary>"Encerramento" ou "Devolucao".</summary>
    public string Momento { get; set; } = string.Empty;
    public string AutorNome { get; set; } = string.Empty;
    public string AutorPerfil { get; set; } = string.Empty;
    public decimal? Nota { get; set; }
    public string? PontosPositivos { get; set; }
    public string? PontosMelhoria { get; set; }
    public string? Observacoes { get; set; }
    public string? MotivoDevolucao { get; set; }
    public DateTime CriadoEm { get; set; }
    public DateTime? AtualizadoEm { get; set; }
    /// <summary>So o autor edita (decisao de 29/11).</summary>
    public bool PodeEditar { get; set; }
    /// <summary>
    /// Versoes anteriores, da mais nova para a mais antiga (item 18, 30/11:
    /// editar nao apaga o que estava escrito).
    /// </summary>
    public List<FeedbackCursoVersaoResponseDto> Versoes { get; set; } = new();
}

public class FeedbackCursoVersaoResponseDto
{
    public int Id { get; set; }
    public decimal? Nota { get; set; }
    public string? PontosPositivos { get; set; }
    public string? PontosMelhoria { get; set; }
    public string? Observacoes { get; set; }
    public string? MotivoDevolucao { get; set; }
    public DateTime ValidaDesde { get; set; }
    public DateTime SubstituidaEm { get; set; }
}
