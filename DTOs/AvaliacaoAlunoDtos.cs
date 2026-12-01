using System.ComponentModel.DataAnnotations;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.DTOs;

public class AvaliacaoAlunoResponseDto
{
    public int Id { get; set; }
    public int MatriculaId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public int? TurmaId { get; set; }
    public string TurmaNome { get; set; } = string.Empty;
    public int CursoId { get; set; }
    public string CursoTitulo { get; set; } = string.Empty;
    public int? ModuloId { get; set; }
    public string ModuloTitulo { get; set; } = string.Empty;
    public int? ConteudoDidaticoId { get; set; }
    public string ConteudoDidaticoTitulo { get; set; } = string.Empty;
    public TipoAvaliacao TipoAvaliacao { get; set; }
    public StatusPublicacao StatusPublicacao { get; set; }
    public DateTime? DataAbertura { get; set; }
    public DateTime? DataFechamento { get; set; }
    public int TentativasPermitidas { get; set; }
    public int TentativasRealizadas { get; set; }
    public int TentativasRestantes { get; set; }
    public int? TempoLimiteMinutos { get; set; }
    public decimal NotaMaxima { get; set; }
    public int TotalQuestoes { get; set; }
    public decimal? UltimaNota { get; set; }

    /// <summary>
    /// Maior nota (0 a 10) entre as tentativas corrigidas - e a que vale na
    /// media e no certificado (decisao F1 da auditoria de 26/11). Null sem
    /// tentativa corrigida.
    /// </summary>
    public decimal? MelhorNota { get; set; }
    public StatusTentativaAvaliacao? UltimoStatusTentativa { get; set; }
    public int? UltimaTentativaId { get; set; }
    public DateTime? PublicadoEm { get; set; }

    /// <summary>
    /// Quiz vinculado a um conteudo libera quando esse conteudo e concluido;
    /// quiz solto do modulo exige 100% dos conteudos daquele modulo; avaliacao
    /// sem modulo (prova/exercicio final) exige 100% dos conteudos do curso
    /// inteiro mais todos os quizzes ja enviados. Ver LiberacaoAvaliacoesInfo.
    /// </summary>
    public bool ProgressoLiberado { get; set; } = true;

    // Tentativa extra paga (30/11). TentativasPermitidas/Restantes acima ja
    // somam as extras compradas. Reprovada = Prova/Exercicio sem tentativa
    // restante e melhor nota abaixo de 7,0.
    public int TentativasExtrasCompradas { get; set; }
    public int MaximoTentativasExtras { get; set; } = TentativaExtraComprada.MaximoPorAvaliacao;
    public bool Reprovada { get; set; }
    public bool PodeComprarTentativaExtra { get; set; }
    public decimal PrecoTentativaExtra { get; set; }
}

public class AlternativaQuestaoAlunoResponseDto
{
    public int Id { get; set; }
    public string Letra { get; set; } = string.Empty;
    public string Texto { get; set; } = string.Empty;
    public int Ordem { get; set; }
}

public class AfirmativaQuestaoAlunoResponseDto
{
    public int Id { get; set; }
    public string Numero { get; set; } = string.Empty;
    public string Texto { get; set; } = string.Empty;
    public int Ordem { get; set; }
}

public class QuestaoAvaliacaoAlunoResponseDto
{
    public int Id { get; set; }
    public int AvaliacaoId { get; set; }
    public int Ordem { get; set; }
    public string Contexto { get; set; } = string.Empty;
    public string Enunciado { get; set; } = string.Empty;
    public TipoQuestao TipoQuestao { get; set; }
    public decimal Pontos { get; set; }
    public List<AlternativaQuestaoAlunoResponseDto> Alternativas { get; set; } = new();
    public List<AfirmativaQuestaoAlunoResponseDto> Afirmativas { get; set; } = new();
    public List<AnexoQuestaoBancoResponseDto> Anexos { get; set; } = new();
}

public class RespostaAvaliacaoAlunoDto
{
    [Required]
    public int QuestaoId { get; set; }

    public int? AlternativaId { get; set; }

    public string RespostaTexto { get; set; } = string.Empty;
}

public class EnviarAvaliacaoAlunoDto
{
    [MinLength(1)]
    public List<RespostaAvaliacaoAlunoDto> Respostas { get; set; } = new();

    /// <summary>
    /// Momento (UTC) em que o aluno abriu a avaliacao no cliente - usado so
    /// pra aceitar o envio quando o professor arquiva/despublica a avaliacao
    /// depois que o aluno ja comecou a responder (ver AvaliacaoService.
    /// EnviarRespostasAlunoAsync). Opcional pra nao quebrar um cliente antigo
    /// que ainda nao manda esse campo - nesse caso, so o envio pra avaliacao
    /// ainda Publicada continua aceito, como sempre foi.
    /// </summary>
    public DateTime? IniciadaEm { get; set; }
}

public class TentativaAvaliacaoAlunoResponseDto
{
    public int Id { get; set; }
    public int AvaliacaoId { get; set; }
    public int MatriculaId { get; set; }
    public int NumeroTentativa { get; set; }
    public StatusTentativaAvaliacao StatusTentativa { get; set; }
    public decimal NotaBruta { get; set; }
    public decimal NotaMaxima { get; set; }
    public DateTime IniciadaEm { get; set; }
    public DateTime? EnviadaEm { get; set; }
    public DateTime? CorrigidaEm { get; set; }
}
