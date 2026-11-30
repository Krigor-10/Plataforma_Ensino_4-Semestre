using System.ComponentModel.DataAnnotations;

namespace PlataformaEnsino.API.DTOs;

public class CriarModuloDto
{
    [Required(ErrorMessage = "O título do módulo é obrigatório.")]
    [StringLength(150)]
    public string Titulo { get; set; } = string.Empty;

    [Required(ErrorMessage = "O curso é obrigatório.")]
    public int CursoId { get; set; }
}
