using System.ComponentModel.DataAnnotations;

namespace PlataformaEnsino.API.DTOs;

public class AtualizarModuloDto
{
    [Required(ErrorMessage = "O título do módulo é obrigatório.")]
    [StringLength(150)]
    public string Titulo { get; set; } = string.Empty;
}
