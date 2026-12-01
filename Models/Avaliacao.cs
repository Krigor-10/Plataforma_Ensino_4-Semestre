using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace PlataformaEnsino.API.Models;

public class Avaliacao
{
    public int Id { get; set; }

    [Required]
    [StringLength(180)]
    public string Titulo { get; set; } = string.Empty;

    [StringLength(500)]
    public string Descricao { get; set; } = string.Empty;

    public int ProfessorAutorId { get; private set; }
    public int? TurmaId { get; set; }
    public int CursoId { get; private set; }
    public int? ModuloId { get; set; }
    public int? ConteudoDidaticoId { get; set; }

    public TipoAvaliacao TipoAvaliacao { get; set; } = TipoAvaliacao.Quiz;
    public StatusPublicacao StatusPublicacao { get; private set; } = StatusPublicacao.Rascunho;
    public DateTime? DataAbertura { get; set; }
    public DateTime? DataFechamento { get; set; }
    public int TentativasPermitidas { get; private set; } = 1;
    public int? TempoLimiteMinutos { get; set; }
    /// <summary>
    /// Toda avaliacao vale de 0 a 10 (decisao F0 da auditoria de 26/11, docs/
    /// auditorias/AUDITORIA-PENDENCIAS-REGRAS-2026-11-26.md): a nota e a
    /// proporcao de acertos (pontos obtidos / pontos totais das questoes x 10),
    /// e a nota final do curso e a media SIMPLES das avaliacoes. NotaMaxima e
    /// PesoNota continuam no banco so por compatibilidade - o servico sempre
    /// grava EscalaNota e PesoNotaUnico, ignorando o que o cliente mandar.
    /// </summary>
    public const decimal EscalaNota = 10m;
    public const decimal PesoNotaUnico = 1m;

    /// <summary>Limite de tentativas do quiz (decisao E3 da auditoria de 26/11).</summary>
    public const int MaximoTentativasQuiz = 10;

    /// <summary>
    /// Nota minima de aprovacao (0 a 10): a nota final do curso precisa dela
    /// pro certificado (CertificadoService) e, abaixo dela numa Prova/Exercicio
    /// sem tentativa restante, o aluno pode comprar tentativa extra (30/11).
    /// </summary>
    public const decimal NotaMinimaAprovacao = 7m;

    public decimal NotaMaxima { get; set; } = EscalaNota;
    public decimal PesoNota { get; set; } = PesoNotaUnico;
    public decimal PesoProgresso { get; set; } = 1;

    /// <summary>
    /// Nota de 0 a 10 pela proporcao de acertos. Sem pontos totais (nenhuma
    /// questao pontuada) a nota e 0.
    /// </summary>
    public static decimal CalcularNotaNaEscala(decimal pontosObtidos, decimal pontosTotais)
    {
        if (pontosTotais <= 0)
        {
            return 0m;
        }

        var nota = pontosObtidos / pontosTotais * EscalaNota;
        return decimal.Round(Math.Clamp(nota, 0m, EscalaNota), 2, MidpointRounding.AwayFromZero);
    }
    public DateTime? PublicadoEm { get; private set; }
    public DateTime CriadoEm { get; private set; } = DateTime.UtcNow;
    public DateTime? AtualizadoEm { get; private set; }

    [JsonIgnore]
    [ValidateNever]
    public Professor? ProfessorAutor { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Turma? Turma { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Modulo? Modulo { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public ConteudoDidatico? ConteudoDidatico { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public List<QuestaoPublicada> Questoes { get; set; } = new();

    [JsonIgnore]
    [ValidateNever]
    public List<TentativaAvaliacao> Tentativas { get; set; } = new();

    [JsonIgnore]
    [ValidateNever]
    public List<LancamentoNotaAluno> LancamentosNota { get; set; } = new();

    public void DefinirAutor(int professorAutorId)
    {
        if (professorAutorId <= 0)
        {
            throw new ArgumentException("O professor autor informado é inválido.");
        }

        ProfessorAutorId = professorAutorId;
    }

    public void DefinirCurso(int cursoId)
    {
        if (cursoId <= 0)
        {
            throw new ArgumentException("O curso informado é inválido.");
        }

        CursoId = cursoId;
    }

    public void DefinirTentativasPermitidas(int tentativasPermitidas)
    {
        if (tentativasPermitidas <= 0)
        {
            throw new ArgumentException("A quantidade de tentativas permitidas deve ser maior que zero.");
        }

        TentativasPermitidas = tentativasPermitidas;
    }

    public void Publicar(DateTime? publicadoEm = null)
    {
        StatusPublicacao = StatusPublicacao.Publicado;
        PublicadoEm = publicadoEm ?? DateTime.UtcNow;
        AtualizadoEm = publicadoEm ?? DateTime.UtcNow;
    }

    public void Arquivar(DateTime? atualizadoEm = null)
    {
        StatusPublicacao = StatusPublicacao.Arquivado;
        AtualizadoEm = atualizadoEm ?? DateTime.UtcNow;
    }

    public void VoltarParaRascunho(DateTime? atualizadoEm = null)
    {
        StatusPublicacao = StatusPublicacao.Rascunho;
        // PublicadoEm NAO zera aqui - vira um marcador historico de "ja esteve
        // publicada alguma vez", usado pela janela de graca do envio do aluno
        // quando a avaliacao e despublicada no meio de uma resposta (ver
        // AvaliacaoService.EnviarRespostasAlunoAsync/ValidarJanelaDeGraca).
        AtualizadoEm = atualizadoEm ?? DateTime.UtcNow;
    }

    public void MarcarAtualizacao(DateTime? atualizadoEm = null)
    {
        AtualizadoEm = atualizadoEm ?? DateTime.UtcNow;
    }
}
