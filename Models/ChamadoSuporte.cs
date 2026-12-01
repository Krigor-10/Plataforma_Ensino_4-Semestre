using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;

namespace PlataformaEnsino.API.Models;

public enum StatusChamadoSuporte
{
    Aberto = 1,
    Respondido = 2,
    Resolvido = 3
}

// Assunto escolhido pelo aluno no formulario (30/11): decide quem responde.
// So CursoConteudo vai pro Coordenador do curso; o resto vai pro Admin.
// Outro = chamado antigo ou aberto pelo app antigo, que nao manda assunto
// (esses seguem a regra anterior: com curso vai pro Coordenador).
public enum AssuntoChamadoSuporte
{
    Outro = 0,
    CursoConteudo = 1,
    Pagamento = 2,
    Certificado = 3,
    Conta = 4,
    Plataforma = 5
}

// Fluxo-chatbot Fase 1: o aluno abre quando o Assistente nao resolve.
// CoordenadorDestinoId null = foi pra Admin (conta/pagamento/plataforma ou
// curso sem coordenador); preenchido = foi pro Coordenador daquele curso.
// Admin sempre ve todos, independente de CoordenadorDestinoId (ver
// ChamadoSuporteService). Reabertura so dentro de 7 dias de ResolvidoEm.
public class ChamadoSuporte
{
    public int Id { get; set; }

    public int AlunoId { get; set; }

    public int? CursoId { get; set; }

    public int? CoordenadorDestinoId { get; private set; }

    public int? ConversaId { get; private set; }

    public AssuntoChamadoSuporte Assunto { get; private set; } = AssuntoChamadoSuporte.Outro;

    public StatusChamadoSuporte Status { get; private set; } = StatusChamadoSuporte.Aberto;

    public string Resumo { get; private set; } = string.Empty;

    public DateTime CriadoEm { get; private set; } = DateTime.UtcNow;

    public DateTime AtualizadoEm { get; private set; } = DateTime.UtcNow;

    public DateTime? ResolvidoEm { get; private set; }

    [JsonIgnore]
    [ValidateNever]
    public Aluno? Aluno { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Curso? Curso { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public Coordenador? CoordenadorDestino { get; set; }

    [JsonIgnore]
    [ValidateNever]
    public List<MensagemChamado> Mensagens { get; set; } = new();

    public static ChamadoSuporte Abrir(
        int alunoId,
        int? cursoId,
        int? coordenadorDestinoId,
        string resumo,
        int? conversaId,
        AssuntoChamadoSuporte assunto = AssuntoChamadoSuporte.Outro)
    {
        if (alunoId <= 0)
        {
            throw new ArgumentException("O aluno informado é inválido.");
        }

        if (string.IsNullOrWhiteSpace(resumo))
        {
            throw new ArgumentException("O resumo do chamado não pode ser vazio.");
        }

        var agora = DateTime.UtcNow;
        return new ChamadoSuporte
        {
            AlunoId = alunoId,
            CursoId = cursoId,
            CoordenadorDestinoId = coordenadorDestinoId,
            Resumo = resumo,
            ConversaId = conversaId,
            Assunto = assunto,
            Status = StatusChamadoSuporte.Aberto,
            CriadoEm = agora,
            AtualizadoEm = agora
        };
    }

    public void MarcarComoRespondido(DateTime? momento = null)
    {
        Status = StatusChamadoSuporte.Respondido;
        AtualizadoEm = momento ?? DateTime.UtcNow;
    }

    public void MarcarComoAberto(DateTime? momento = null)
    {
        Status = StatusChamadoSuporte.Aberto;
        AtualizadoEm = momento ?? DateTime.UtcNow;
    }

    public void Resolver(DateTime? momento = null)
    {
        var agora = momento ?? DateTime.UtcNow;
        Status = StatusChamadoSuporte.Resolvido;
        ResolvidoEm = agora;
        AtualizadoEm = agora;
    }

    // Encaminhar (30/11): rede de seguranca pra quando o aluno escolhe o
    // assunto errado. Volta pra Aberto, pra quem recebe ver como pendente.
    public void EncaminharParaAdmin(DateTime? momento = null)
    {
        GarantirQuePodeEncaminhar();
        if (CoordenadorDestinoId is null)
        {
            throw new InvalidOperationException("Este chamado já está com a administração.");
        }

        CoordenadorDestinoId = null;
        Status = StatusChamadoSuporte.Aberto;
        AtualizadoEm = momento ?? DateTime.UtcNow;
    }

    public void EncaminharParaCoordenador(int cursoId, int coordenadorId, DateTime? momento = null)
    {
        GarantirQuePodeEncaminhar();
        if (CoordenadorDestinoId is not null)
        {
            throw new InvalidOperationException("Este chamado já está com um coordenador.");
        }

        CursoId = cursoId;
        CoordenadorDestinoId = coordenadorId;
        Assunto = AssuntoChamadoSuporte.CursoConteudo;
        Status = StatusChamadoSuporte.Aberto;
        AtualizadoEm = momento ?? DateTime.UtcNow;
    }

    private void GarantirQuePodeEncaminhar()
    {
        if (Status == StatusChamadoSuporte.Resolvido)
        {
            throw new InvalidOperationException("Chamado resolvido não pode ser encaminhado.");
        }
    }

    // Prazo de 7 dias contado de ResolvidoEm, igual a regra combinada com o
    // usuario - depois disso o aluno precisa abrir um chamado novo.
    public void Reabrir(DateTime? momento = null)
    {
        if (Status != StatusChamadoSuporte.Resolvido || ResolvidoEm is null)
        {
            throw new InvalidOperationException("Só é possível reabrir um chamado resolvido.");
        }

        var agora = momento ?? DateTime.UtcNow;
        if ((agora - ResolvidoEm.Value).TotalDays > 7)
        {
            throw new InvalidOperationException("O prazo de 7 dias para reabrir este chamado já passou.");
        }

        Status = StatusChamadoSuporte.Aberto;
        ResolvidoEm = null;
        AtualizadoEm = agora;
    }
}
