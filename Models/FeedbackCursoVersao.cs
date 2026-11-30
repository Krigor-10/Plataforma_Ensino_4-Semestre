using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace PlataformaEnsino.API.Models;

/// <summary>
/// Versao anterior de uma avaliacao do coordenador (FeedbackCurso). Decisao do
/// usuario de 30/11 (item 18 das pendencias): editar uma avaliacao nao pode
/// apagar o que estava escrito - antes de cada edicao, o conteudo atual vira
/// uma versao guardada aqui, e o painel "Avaliacoes do curso" mostra as
/// versoes anteriores.
/// </summary>
public class FeedbackCursoVersao
{
    public int Id { get; set; }

    public int FeedbackCursoId { get; private set; }

    public decimal? Nota { get; private set; }

    public string? PontosPositivos { get; private set; }

    public string? PontosMelhoria { get; private set; }

    public string? Observacoes { get; private set; }

    public string? MotivoDevolucao { get; private set; }

    /// <summary>Quando este conteudo passou a valer (criacao ou edicao anterior).</summary>
    public DateTime ValidaDesde { get; private set; }

    /// <summary>Quando este conteudo foi substituido pela edicao seguinte.</summary>
    public DateTime SubstituidaEm { get; private set; }

    [JsonIgnore]
    [ValidateNever]
    public FeedbackCurso? FeedbackCurso { get; set; }

    public static FeedbackCursoVersao DoConteudoAtual(FeedbackCurso feedback, DateTime substituidaEm)
    {
        ArgumentNullException.ThrowIfNull(feedback);

        return new FeedbackCursoVersao
        {
            FeedbackCursoId = feedback.Id,
            Nota = feedback.Nota,
            PontosPositivos = feedback.PontosPositivos,
            PontosMelhoria = feedback.PontosMelhoria,
            Observacoes = feedback.Observacoes,
            MotivoDevolucao = feedback.MotivoDevolucao,
            ValidaDesde = feedback.AtualizadoEm ?? feedback.CriadoEm,
            SubstituidaEm = substituidaEm
        };
    }
}
