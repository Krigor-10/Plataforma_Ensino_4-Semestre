using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;

namespace PlataformaEnsino.API.Controllers;

// Tentativa extra paga (30/11): preco unico (Admin define) e compra pelo aluno.
[ApiController]
[Route("api/v1/[controller]")]
[Authorize]
public class TentativasExtrasController : ControllerBase
{
    private readonly ITentativaExtraService _tentativaExtraService;

    public TentativasExtrasController(ITentativaExtraService tentativaExtraService)
    {
        _tentativaExtraService = tentativaExtraService;
    }

    [HttpGet("preco")]
    public async Task<IActionResult> ObterPreco()
    {
        return Ok(await _tentativaExtraService.ObterPrecoAsync());
    }

    [HttpPut("preco")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtualizarPreco([FromBody] AtualizarPrecoTentativaExtraDto dto)
    {
        return Ok(await _tentativaExtraService.AtualizarPrecoAsync(dto.Preco));
    }

    [HttpPost]
    [Authorize(Roles = "Aluno")]
    public async Task<IActionResult> Comprar([FromBody] ComprarTentativaExtraDto dto)
    {
        var alunoId = User.ObterUsuarioId();
        if (!alunoId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o aluno autenticado." });
        }

        return Ok(await _tentativaExtraService.ComprarAsync(dto.AvaliacaoId, alunoId.Value));
    }
}
