using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Controllers;

[Route("api/v1/[controller]")]
[ApiController]
public class CursosController : ControllerBase
{
    private readonly ICursoService _cursoService;
    private readonly IArmazenamentoArquivoService _armazenamentoService;
    private readonly ICursoDesempenhoService _cursoDesempenhoService;
    private readonly ICursoInscricoesService _cursoInscricoesService;
    private readonly ICursoAutorizacaoService _cursoAutorizacaoService;
    private readonly ITaxaAdesaoService _taxaAdesaoService;
    private readonly ICursoRevisaoConteudoService _cursoRevisaoConteudoService;
    private readonly IFeedbackCursoService _feedbackCursoService;

    public CursosController(
        ICursoService cursoService,
        IArmazenamentoArquivoService armazenamentoService,
        ICursoDesempenhoService cursoDesempenhoService,
        ICursoInscricoesService cursoInscricoesService,
        ICursoAutorizacaoService cursoAutorizacaoService,
        ITaxaAdesaoService taxaAdesaoService,
        ICursoRevisaoConteudoService cursoRevisaoConteudoService,
        IFeedbackCursoService feedbackCursoService)
    {
        _cursoService = cursoService;
        _cursoDesempenhoService = cursoDesempenhoService;
        _cursoInscricoesService = cursoInscricoesService;
        _armazenamentoService = armazenamentoService;
        _cursoAutorizacaoService = cursoAutorizacaoService;
        _taxaAdesaoService = taxaAdesaoService;
        _cursoRevisaoConteudoService = cursoRevisaoConteudoService;
        _feedbackCursoService = feedbackCursoService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CriarCurso([FromBody] CriarCursoDto dto)
    {
        var criadoPorId = User.ObterUsuarioId();
        if (!criadoPorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o usuário autenticado." });
        }

        var novoCurso = await _cursoService.CriarCursoAsync(dto, criadoPorId.Value);
        return CreatedAtAction(nameof(ObterCursoPorId), new { id = novoCurso.Id }, novoCurso);
    }

    [HttpGet]
    public async Task<IActionResult> ListarTodos()
    {
        var cursos = await _cursoService.ListarTodosCursosAsync();
        return Ok(cursos);
    }

    // Auditoria de 01/12 (itens 4 e 6): por curso do professor, a nota do
    // encerramento mais recente do coordenador e o aviso de devolvido/reaberto
    // (so enquanto o curso esta em montagem).
    [HttpGet("meus/situacao-coordenador")]
    [Authorize(Roles = "Professor")]
    public async Task<IActionResult> ListarSituacaoCoordenadorDosMeusCursos()
    {
        var professorId = ObterProfessorId();
        if (!professorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o professor autenticado." });
        }

        return Ok(await _feedbackCursoService.ListarSituacaoParaProfessorAsync(professorId.Value));
    }

    [HttpGet("meus")]
    [Authorize(Roles = "Professor")]
    public async Task<IActionResult> ListarMeusCursos()
    {
        var professorId = ObterProfessorId();
        if (!professorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o professor autenticado." });
        }

        var cursos = await _cursoService.ListarCursosPorProfessorAsync(professorId.Value);
        return Ok(cursos);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> ObterCursoPorId(int id)
    {
        var curso = await _cursoService.ObterCursoPorIdAsync(id);
        return Ok(curso);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtualizarCurso(int id, [FromBody] AtualizarCursoDto dto)
    {
        if (!await _cursoAutorizacaoService.PodeGerenciarCursoAsync(User, id))
        {
            return MensagemAcessoNegado();
        }

        var curso = await _cursoService.AtualizarCursoAsync(id, dto);
        return Ok(curso);
    }

    [HttpPut("{id:int}/coordenador")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtribuirCoordenador(int id, [FromBody] int coordenadorId)
    {
        await _cursoService.AtribuirCoordenadorAsync(id, coordenadorId);
        return Ok(new
        {
            mensagem = coordenadorId == 0
                ? "Curso marcado como aguardando coordenador."
                : "Coordenador atribuido ao curso com sucesso."
        });
    }

    // Foto de capa e responsabilidade exclusiva do Admin (mesma regra do valor).
    [HttpPost("{id:int}/professores/{professorId:int}")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> VincularProfessor(int id, int professorId)
    {
        if (!await _cursoAutorizacaoService.PodeGerenciarCursoAsync(User, id))
        {
            return MensagemAcessoNegado();
        }

        await _cursoService.VincularProfessorAsync(id, professorId);
        return Ok(new { mensagem = "Professor vinculado ao curso com sucesso." });
    }

    [HttpDelete("{id:int}/professores/{professorId:int}")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> DesvincularProfessor(int id, int professorId)
    {
        if (!await _cursoAutorizacaoService.PodeGerenciarCursoAsync(User, id))
        {
            return MensagemAcessoNegado();
        }

        await _cursoService.DesvincularProfessorAsync(id, professorId);
        return Ok(new { mensagem = "Professor desvinculado do curso com sucesso." });
    }

    [HttpGet("{id:int}/professores")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> ListarProfessoresVinculados(int id)
    {
        var professores = await _cursoService.ListarProfessoresVinculadosAsync(id);
        return Ok(professores.Select(professor => new ProfessorResponseDto
        {
            CodigoRegistro = professor.CodigoRegistro,
            Especialidade = professor.Especialidade
        }.PreencherCamposBase(professor)));
    }

    // Curso Acompanhado: professor marca sua parte como concluida, o que
    // notifica o coordenador responsavel pra revisar e encerrar.
    [HttpPost("{id:int}/concluir")]
    [Authorize(Roles = "Professor")]
    public async Task<IActionResult> ConcluirCurso(int id)
    {
        var professorId = ObterProfessorId();
        if (!professorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o professor autenticado." });
        }

        await _cursoService.ConcluirCursoComoProfessorAsync(id, professorId.Value);
        return Ok(new { mensagem = "Curso marcado como concluído. O coordenador foi notificado." });
    }

    // So o coordenador responsavel pelo curso pode encerrar — nao o Admin
    // (decisao explicita do negocio). Encerrar bloqueia conteudo/avaliacao/
    // matricula novos e libera a elegibilidade de certificado pra quem ja
    // cumpriu os requisitos.
    [HttpPost("{id:int}/encerrar")]
    [Authorize(Roles = "Coordenador")]
    public async Task<IActionResult> EncerrarCurso(int id, [FromBody] EncerrarCursoDto? dto)
    {
        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        // Item 1 da auditoria de 28/11: avaliacao opcional para o professor.
        await _cursoService.EncerrarCursoAsync(id, coordenadorId.Value, dto?.Avaliacao);
        return Ok(new { mensagem = "Curso encerrado com sucesso." });
    }

    [HttpPost("{id:int}/reabrir")]
    [Authorize(Roles = "Coordenador")]
    public async Task<IActionResult> ReabrirCurso(int id, [FromBody] ReabrirCursoDto? dto)
    {
        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        await _cursoService.ReabrirCursoAsync(id, coordenadorId.Value, dto?.Motivo);
        return Ok(new { mensagem = "Curso reaberto com sucesso." });
    }

    // Desfaz a conclusao do professor sem encerrar/reabrir - destrava a
    // edicao e volta o curso pra "Em andamento" direto de "Aguardando
    // encerramento". Coordenador: Gratuito/Acompanhado. Admin: so Pago, que
    // nao passa pelo coordenador (teste de fluxos de 27/11).
    [HttpPost("{id:int}/devolver-ao-professor")]
    [Authorize(Roles = "Coordenador,Admin")]
    public async Task<IActionResult> DevolverAoProfessor(int id, [FromBody] DevolverAoProfessorDto? dto)
    {
        if (User.IsInRole("Admin"))
        {
            await _cursoService.DevolverPagoAoProfessorComoAdminAsync(id, dto?.Motivo, User.ObterUsuarioId());
            return Ok(new { mensagem = "Curso devolvido ao professor para ajustes." });
        }

        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        await _cursoService.DevolverAoProfessorAsync(id, coordenadorId.Value, dto?.Motivo, dto?.Avaliacao);
        return Ok(new { mensagem = "Curso devolvido ao professor para ajustes." });
    }

    // Item 1 da auditoria de 28/11: avaliacoes do curso pelo coordenador
    // (encerramento/devolucao), mais nova primeiro. Professor do curso, Admin
    // e o coordenador veem; aluno nunca.
    [HttpGet("{id:int}/feedbacks")]
    [Authorize(Roles = "Admin,Coordenador,Professor")]
    public async Task<IActionResult> ListarFeedbacks(int id)
    {
        var usuarioId = User.ObterUsuarioId();
        if (!usuarioId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o usuário autenticado." });
        }

        var perfil = User.IsInRole("Admin") ? "Admin" : User.IsInRole("Coordenador") ? "Coordenador" : "Professor";
        var feedbacks = await _feedbackCursoService.ListarAsync(id, usuarioId.Value, perfil);
        if (feedbacks is null)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { mensagem = "Você não tem permissão para ver as avaliações deste curso." });
        }

        return Ok(feedbacks);
    }

    // So o autor edita (decisao de 29/11); o professor e avisado de novo.
    [HttpPut("{id:int}/feedbacks/{feedbackId:int}")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> AtualizarFeedback(int id, int feedbackId, [FromBody] AtualizarFeedbackCursoDto dto)
    {
        var usuarioId = User.ObterUsuarioId();
        if (!usuarioId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o usuário autenticado." });
        }

        var feedback = await _feedbackCursoService.AtualizarAsync(id, feedbackId, usuarioId.Value, dto);
        return Ok(feedback);
    }

    // Preco/descricao do pacote (venda) sao responsabilidade exclusiva do
    // Admin, assim como preco e modelo em AtualizarCurso.
    [HttpPut("{id:int}/pacote")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> AtualizarPacote(int id, [FromBody] AtualizarPacoteCursoDto dto)
    {
        var curso = await _cursoService.DefinirPacoteAsync(id, dto);
        return Ok(curso);
    }

    // Home publica (docs/historico/home-publica): o Admin destaca o curso na vitrine.
    [HttpPut("{id:int}/destaque")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DefinirDestaque(int id, [FromBody] DefinirDestaqueCursoDto dto)
    {
        var curso = await _cursoService.DefinirDestaqueAsync(id, dto.EmDestaque);
        return Ok(curso);
    }

    [HttpPost("{id:int}/venda/publicar")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PublicarCursoParaVenda(int id)
    {
        await _cursoService.PublicarParaVendaAsync(id);
        return Ok(new { mensagem = "Curso publicado para venda com sucesso." });
    }

    [HttpPost("{id:int}/venda/despublicar")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> DespublicarCursoDaVenda(int id)
    {
        await _cursoService.DespublicarDaVendaAsync(id);
        return Ok(new { mensagem = "Curso removido da venda com sucesso." });
    }

    [HttpPost("{id:int}/imagem")]
    [Authorize(Roles = "Admin")]
    [RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> EnviarImagemCurso(int id, [FromForm] IFormFile imagem)
    {
        if (!await _cursoAutorizacaoService.PodeGerenciarCursoAsync(User, id))
        {
            return MensagemAcessoNegado();
        }

        var imagemUrl = await _armazenamentoService.SalvarArquivoAsync(
            imagem,
            "cursos",
            new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif" },
            5_000_000L);

        var cursoAtualizado = await _cursoService.DefinirImagemAsync(id, imagemUrl);
        return Ok(cursoAtualizado);
    }

    [HttpGet("taxa-adesao")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> ObterTaxaAdesao([FromQuery] DateTime dataInicio, [FromQuery] DateTime dataFim, [FromQuery] string agrupamento = "mensal")
    {
        if (User.IsInRole("Admin"))
        {
            var taxaAdesaoAdmin = await _taxaAdesaoService.ObterParaAdminAsync(dataInicio, dataFim, agrupamento);
            return Ok(taxaAdesaoAdmin);
        }

        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        var taxaAdesaoCoordenador = await _taxaAdesaoService.ObterParaCoordenadorAsync(coordenadorId.Value, dataInicio, dataFim, agrupamento);
        return Ok(taxaAdesaoCoordenador);
    }

    // Tela "Inscricoes" do Admin (PROMPT-agente-tela-inscricoes.md) - funil
    // de vendas/inscricao por curso, nao confundir com /desempenho (usado
    // por Coordenador/Professor, pedagogico). "de"/"ate" opcionais, formato
    // AAAA-MM-DD.
    [HttpGet("inscricoes")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ListarInscricoes([FromQuery] DateTime? de, [FromQuery] DateTime? ate)
    {
        var inscricoes = await _cursoInscricoesService.ObterInscricoesAsync(de, ate);
        return Ok(inscricoes);
    }

    [HttpGet("desempenho")]
    [Authorize(Roles = "Coordenador,Professor,Admin")]
    public async Task<IActionResult> ListarDesempenho()
    {
        if (User.IsInRole("Admin"))
        {
            var desempenhoAdmin = await _cursoDesempenhoService.ObterDesempenhoParaAdminAsync();
            return Ok(desempenhoAdmin);
        }

        if (User.IsInRole("Professor"))
        {
            var professorId = ObterProfessorId();
            if (!professorId.HasValue)
            {
                return Unauthorized(new { mensagem = "Não foi possível identificar o professor autenticado." });
            }

            var desempenhoProfessor = await _cursoDesempenhoService.ObterDesempenhoPorProfessorAsync(professorId.Value);
            return Ok(desempenhoProfessor);
        }

        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        var desempenho = await _cursoDesempenhoService.ObterDesempenhoPorCoordenadorAsync(coordenadorId.Value);
        return Ok(desempenho);
    }

    [HttpGet("{id:int}/desempenho")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> ObterDesempenhoPorCurso(int id)
    {
        if (User.IsInRole("Admin"))
        {
            var desempenhoAdmin = await _cursoDesempenhoService.ObterDesempenhoPorCursoParaAdminAsync(id);
            return Ok(desempenhoAdmin);
        }

        var coordenadorId = ObterCoordenadorId();
        if (!coordenadorId.HasValue)
        {
            return Unauthorized(new { mensagem = "Não foi possível identificar o coordenador autenticado." });
        }

        var desempenho = await _cursoDesempenhoService.ObterDesempenhoPorCursoAsync(id, coordenadorId.Value);
        return Ok(desempenho);
    }

    // Parte 3/3 do fluxo-coordenador: visao de leitura do conteudo publicado
    // (modulos, materiais, avaliacoes com gabarito), pra Coordenador e Admin
    // acompanharem a qualidade do ensino antes de encerrar o curso. Nenhuma
    // rota de escrita nova - ver CursoRevisaoConteudoService.
    [HttpGet("{id:int}/revisao-conteudo")]
    [Authorize(Roles = "Admin,Coordenador")]
    public async Task<IActionResult> ObterRevisaoConteudo(int id)
    {
        if (!await _cursoAutorizacaoService.PodeGerenciarCursoAsync(User, id))
        {
            return MensagemAcessoNegado();
        }

        var revisao = await _cursoRevisaoConteudoService.ObterRevisaoConteudoAsync(id);
        return Ok(revisao);
    }

    private int? ObterProfessorId() => User.ObterUsuarioId();

    private int? ObterCoordenadorId() => User.ObterUsuarioId();

    private ObjectResult MensagemAcessoNegado() =>
        StatusCode(StatusCodes.Status403Forbidden, new { mensagem = "Você não tem permissão para gerenciar este curso." });
}
