using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.DTOs;

public class AbrirChamadoDto
{
    public int? ConversaId { get; set; }
    public int? CursoId { get; set; }
    public string Texto { get; set; } = string.Empty;

    // Nulo = app antigo (antes de 30/11), que nao manda assunto: segue a regra
    // anterior (com curso vai pro Coordenador do curso).
    public AssuntoChamadoSuporte? Assunto { get; set; }
}

// Destino: "Admin" ou "Coordenador". CursoId so e usado ao mandar pro
// Coordenador um chamado que ainda nao tem curso.
public class EncaminharChamadoDto
{
    public string Destino { get; set; } = string.Empty;
    public int? CursoId { get; set; }
}

public class ResponderChamadoDto
{
    public string Texto { get; set; } = string.Empty;
}

public class MensagemChamadoResponseDto
{
    public int Id { get; set; }
    public int AutorId { get; set; }
    public string AutorNome { get; set; } = string.Empty;
    public string Texto { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
}

public class ChamadoSuporteResponseDto
{
    public int Id { get; set; }
    public int AlunoId { get; set; }
    public string AlunoNome { get; set; } = string.Empty;
    public int? CursoId { get; set; }
    public string? CursoTitulo { get; set; }
    public int? CoordenadorDestinoId { get; set; }
    public AssuntoChamadoSuporte Assunto { get; set; }
    public StatusChamadoSuporte Status { get; set; }
    public string Resumo { get; set; } = string.Empty;
    public DateTime CriadoEm { get; set; }
    public DateTime AtualizadoEm { get; set; }
    public DateTime? ResolvidoEm { get; set; }
    public List<MensagemChamadoResponseDto> Mensagens { get; set; } = new();
}
