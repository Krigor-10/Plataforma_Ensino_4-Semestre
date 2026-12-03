namespace PlataformaEnsino.API.DTOs;

// Home publica (docs/historico/home-publica): PUT /Cursos/{id}/destaque, so o Admin.
public class DefinirDestaqueCursoDto
{
    public bool EmDestaque { get; set; }
}
