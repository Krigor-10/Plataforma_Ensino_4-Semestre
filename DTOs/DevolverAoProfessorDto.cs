using System.ComponentModel.DataAnnotations;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.DTOs;

public class DevolverAoProfessorDto
{
    // Item 1 da auditoria de 28/11: o motivo passa a ser gravado
    // (FeedbackCurso) e a notificacao fica curta - por isso o limite subiu de
    // 500 (tamanho da notificacao) para 2000.
    [StringLength(FeedbackCurso.TamanhoMaximoTexto)]
    public string? Motivo { get; set; }

    public AvaliacaoCursoCoordenadorDto? Avaliacao { get; set; }
}
