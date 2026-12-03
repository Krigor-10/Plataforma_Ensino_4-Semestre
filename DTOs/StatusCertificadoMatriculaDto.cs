namespace PlataformaEnsino.API.DTOs;

public class StatusCertificadoMatriculaDto
{
    public int MatriculaId { get; set; }
    public int CursoId { get; set; }
    public bool CertificadoDisponivel { get; set; }
    public List<string> PendenciasCertificado { get; set; } = new();
    public DateTime? CertificadoEmitidoEm { get; set; }
    public DateTime? CertificadoRevogadoEm { get; set; }

    /// <summary>
    /// Situacao resumida pra tela, calculada no servidor (docs/historico/certificados-
    /// mobile/PROMPT-agente-certificados-mobile.md, item 1): Emitido,
    /// AguardandoPagamento, EmAndamento, AvaliacaoPendente (prova/exercicio
    /// ainda nao feita), AguardandoCorrecao (enviada, sem correcao),
    /// NotaAbaixoDoMinimo, AguardandoConclusaoProfessor (Acompanhado, professor
    /// ainda nao concluiu), AguardandoEncerramento (Acompanhado, falta o
    /// coordenador) ou Disponivel - item 3 da auditoria de 28/11.
    /// </summary>
    public string Situacao { get; set; } = string.Empty;
}
