using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace PlataformaEnsino.API.Models;

public enum MomentoFeedbackCurso
{
    Encerramento = 1,
    Devolucao = 2,
    // Auditoria de 01/12 (item 6): coordenador reabriu um curso encerrado.
    Reabertura = 3
}

/// <summary>
/// Avaliacao do curso pelo coordenador, para o professor - item 1 da
/// auditoria de 28/11 (docs/auditorias/AUDITORIA-MELHORIAS-WEB-2026-11-28.md,
/// decisoes de 29/11):
/// - registrada no Encerrar e no Devolver ao professor, sempre OPCIONAL;
/// - se o coordenador preencher algum texto da avaliacao, a nota (0 a 10)
///   passa a ser obrigatoria;
/// - o motivo da devolucao (antes so ia no texto da notificacao e se perdia
///   quando era longo) passa a ser gravado aqui tambem - inclusive o do Admin
///   ao devolver um curso Pago (por isso AutorId e Usuario, nao Coordenador);
/// - o professor do curso e o Admin veem tudo (com a nota); o aluno nunca;
/// - so o autor edita, e o professor e avisado de novo.
/// Nao afeta alunos nem certificados.
/// </summary>
public class FeedbackCurso
{
    public const int TamanhoMaximoTexto = 2000;

    public int Id { get; set; }

    public int CursoId { get; private set; }

    public int AutorId { get; private set; }

    public MomentoFeedbackCurso Momento { get; private set; }

    public decimal? Nota { get; private set; }

    public string? PontosPositivos { get; private set; }

    public string? PontosMelhoria { get; private set; }

    public string? Observacoes { get; private set; }

    public string? MotivoDevolucao { get; private set; }

    public DateTime CriadoEm { get; private set; } = DateTime.UtcNow;

    public DateTime? AtualizadoEm { get; private set; }

    [JsonIgnore]
    [ValidateNever]
    public Curso? Curso { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Usuario? Autor { get; set; }

    /// <summary>Versoes anteriores (cada edicao guarda o que estava valendo).</summary>
    [JsonIgnore]
    [ValidateNever]
    public List<FeedbackCursoVersao> Versoes { get; set; } = new();

    public bool TemAvaliacao => Nota.HasValue;

    /// <summary>
    /// Encerramento: devolve null quando nao ha nada para guardar (a avaliacao
    /// e opcional e nao vira linha vazia no banco). Devolucao e Reabertura
    /// sempre gravam (auditoria de 01/12, item 6): o registro e o que marca o
    /// curso como "devolvido/reaberto" para o professor, com ou sem motivo.
    /// </summary>
    public static FeedbackCurso? Criar(
        int cursoId,
        int autorId,
        MomentoFeedbackCurso momento,
        decimal? nota,
        string? pontosPositivos,
        string? pontosMelhoria,
        string? observacoes,
        string? motivoDevolucao)
    {
        var feedback = new FeedbackCurso
        {
            CursoId = cursoId,
            AutorId = autorId,
            Momento = momento,
            CriadoEm = DateTime.UtcNow
        };

        feedback.Preencher(nota, pontosPositivos, pontosMelhoria, observacoes, AceitaMotivo(momento) ? motivoDevolucao : null);

        return feedback.EstaVazio() && momento == MomentoFeedbackCurso.Encerramento ? null : feedback;
    }

    private static bool AceitaMotivo(MomentoFeedbackCurso momento) =>
        momento is MomentoFeedbackCurso.Devolucao or MomentoFeedbackCurso.Reabertura;

    public void Atualizar(decimal? nota, string? pontosPositivos, string? pontosMelhoria, string? observacoes, string? motivoDevolucao)
    {
        Preencher(nota, pontosPositivos, pontosMelhoria, observacoes, AceitaMotivo(Momento) ? motivoDevolucao : null);

        if (EstaVazio())
        {
            throw new ArgumentException("Preencha a nota ou algum texto da avaliação.");
        }

        AtualizadoEm = DateTime.UtcNow;
    }

    private void Preencher(decimal? nota, string? pontosPositivos, string? pontosMelhoria, string? observacoes, string? motivoDevolucao)
    {
        var positivos = Tratar(pontosPositivos, "Pontos positivos");
        var melhoria = Tratar(pontosMelhoria, "Pontos de melhoria");
        var obs = Tratar(observacoes, "Observacoes");
        var motivo = Tratar(motivoDevolucao, "Motivo da devolucao");

        if (nota.HasValue && (nota.Value < 0 || nota.Value > 10))
        {
            throw new ArgumentException("A nota do curso deve ficar entre 0 e 10.");
        }

        if (!nota.HasValue && (positivos is not null || melhoria is not null || obs is not null))
        {
            throw new ArgumentException("Informe a nota do curso (0 a 10) para enviar a avaliação.");
        }

        Nota = nota.HasValue ? Math.Round(nota.Value, 2) : null;
        PontosPositivos = positivos;
        PontosMelhoria = melhoria;
        Observacoes = obs;
        MotivoDevolucao = motivo;
    }

    private bool EstaVazio() => !Nota.HasValue && MotivoDevolucao is null;

    private static string? Tratar(string? texto, string nomeCampo)
    {
        if (string.IsNullOrWhiteSpace(texto))
        {
            return null;
        }

        var tratado = texto.Trim();
        if (tratado.Length > TamanhoMaximoTexto)
        {
            throw new ArgumentException($"O campo \"{nomeCampo}\" pode ter no máximo {TamanhoMaximoTexto} caracteres.");
        }

        return tratado;
    }
}
