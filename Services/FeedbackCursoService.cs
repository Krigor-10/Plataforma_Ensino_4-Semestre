using Microsoft.EntityFrameworkCore;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

/// <summary>
/// Item 1 da auditoria de 28/11 (decisoes de 29/11): o professor e o Admin
/// veem a avaliacao do coordenador com a nota; so o autor edita. Ver
/// Models/FeedbackCurso.cs.
/// </summary>
public class FeedbackCursoService : IFeedbackCursoService
{
    private readonly PlataformaContext _context;
    private readonly INotificacaoService _notificacaoService;

    public FeedbackCursoService(PlataformaContext context, INotificacaoService notificacaoService)
    {
        _context = context;
        _notificacaoService = notificacaoService;
    }

    public async Task<IReadOnlyList<FeedbackCursoResponseDto>?> ListarAsync(int cursoId, int usuarioId, string perfil)
    {
        var curso = await _context.Cursos.AsNoTracking()
            .Where(c => c.Id == cursoId)
            .Select(c => new { c.Id, c.CoordenadorId })
            .FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        var podeVer = perfil switch
        {
            "Admin" => true,
            "Coordenador" => curso.CoordenadorId == usuarioId
                || await _context.FeedbacksCurso.AnyAsync(f => f.CursoId == cursoId && f.AutorId == usuarioId),
            "Professor" => await _context.ProfessoresCursos.AnyAsync(v => v.CursoId == cursoId && v.ProfessorId == usuarioId),
            _ => false
        };

        if (!podeVer)
        {
            return null;
        }

        var feedbacks = await _context.FeedbacksCurso.AsNoTracking()
            .Include(f => f.Autor)
            .Include(f => f.Versoes)
            .Where(f => f.CursoId == cursoId)
            .OrderByDescending(f => f.CriadoEm)
            .ThenByDescending(f => f.Id)
            .ToListAsync();

        return feedbacks.Select(f => ParaDto(f, usuarioId)).ToList();
    }

    public async Task<FeedbackCursoResponseDto> AtualizarAsync(int cursoId, int feedbackId, int usuarioId, AtualizarFeedbackCursoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var feedback = await _context.FeedbacksCurso
            .Include(f => f.Autor)
            .Include(f => f.Curso)
            .FirstOrDefaultAsync(f => f.Id == feedbackId && f.CursoId == cursoId)
            ?? throw new KeyNotFoundException("Avaliação não encontrada.");

        if (feedback.AutorId != usuarioId)
        {
            throw new InvalidOperationException("Só quem escreveu a avaliação pode editá-la.");
        }

        // Item 18 (30/11): antes de editar, o conteudo que estava valendo vira
        // uma versao guardada - so quando algo de fato muda.
        var versaoAnterior = FeedbackCursoVersao.DoConteudoAtual(feedback, DateTime.UtcNow);
        feedback.Atualizar(dto.Nota, dto.PontosPositivos, dto.PontosMelhoria, dto.Observacoes, dto.MotivoDevolucao);
        if (MudouConteudo(versaoAnterior, feedback))
        {
            _context.FeedbacksCursoVersoes.Add(versaoAnterior);
        }

        await _context.SaveChangesAsync();

        await _context.Entry(feedback).Collection(f => f.Versoes).LoadAsync();

        // Fora da gravacao, como nos outros avisos: falha ao notificar nao
        // desfaz a edicao.
        var professorIds = await _context.ProfessoresCursos
            .Where(v => v.CursoId == cursoId)
            .Select(v => v.ProfessorId)
            .ToListAsync();

        var titulo = feedback.Curso?.Titulo ?? "do curso";
        foreach (var professorId in professorIds)
        {
            await _notificacaoService.NotificarAsync(
                professorId,
                "Avaliação do coordenador atualizada",
                $"A avaliação do curso \"{titulo}\" foi atualizada. Veja na tela do curso.",
                TipoNotificacao.FeedbackCoordenador,
                $"/app/conteudos/{cursoId}");
        }

        return ParaDto(feedback, usuarioId);
    }

    public async Task<IReadOnlyList<SituacaoCoordenadorCursoDto>> ListarSituacaoParaProfessorAsync(int professorId)
    {
        var cursos = await _context.Cursos.AsNoTracking()
            .Where(curso => _context.ProfessoresCursos.Any(v => v.ProfessorId == professorId && v.CursoId == curso.Id))
            .ToListAsync();
        var cursoIds = cursos.Select(curso => curso.Id).ToList();

        var feedbacks = await _context.FeedbacksCurso.AsNoTracking()
            .Include(f => f.Autor)
            .Where(f => cursoIds.Contains(f.CursoId))
            .ToListAsync();
        var porCurso = feedbacks.ToLookup(f => f.CursoId);

        return cursos.Select(curso =>
        {
            var registros = porCurso[curso.Id]
                .OrderByDescending(f => f.CriadoEm)
                .ThenByDescending(f => f.Id)
                .ToList();
            var nota = registros.FirstOrDefault(f => f.Momento == MomentoFeedbackCurso.Encerramento && f.Nota.HasValue)?.Nota;
            var ultimo = registros.FirstOrDefault();
            // O aviso some quando o professor conclui de novo (o curso sai de
            // Em andamento) - decisao do usuario.
            var temAviso = ultimo is not null
                && ultimo.Momento is MomentoFeedbackCurso.Devolucao or MomentoFeedbackCurso.Reabertura
                && SituacaoCurso.Calcular(curso) == SituacaoCurso.EmAndamento;

            return new SituacaoCoordenadorCursoDto
            {
                CursoId = curso.Id,
                NotaEncerramento = nota,
                Aviso = temAviso ? ultimo!.Momento.ToString() : null,
                AvisoPerfilAutor = temAviso ? ultimo!.Autor?.TipoUsuario : null,
                AvisoEm = temAviso ? ultimo!.CriadoEm : null,
                AvisoMotivo = temAviso ? ultimo!.MotivoDevolucao : null
            };
        }).ToList();
    }

    private static FeedbackCursoResponseDto ParaDto(FeedbackCurso feedback, int usuarioId) => new()
    {
        Id = feedback.Id,
        CursoId = feedback.CursoId,
        Momento = feedback.Momento.ToString(),
        AutorNome = feedback.Autor?.Nome ?? string.Empty,
        AutorPerfil = feedback.Autor?.TipoUsuario ?? string.Empty,
        Nota = feedback.Nota,
        PontosPositivos = feedback.PontosPositivos,
        PontosMelhoria = feedback.PontosMelhoria,
        Observacoes = feedback.Observacoes,
        MotivoDevolucao = feedback.MotivoDevolucao,
        CriadoEm = feedback.CriadoEm,
        AtualizadoEm = feedback.AtualizadoEm,
        PodeEditar = feedback.AutorId == usuarioId,
        Versoes = feedback.Versoes
            .OrderByDescending(v => v.SubstituidaEm)
            .ThenByDescending(v => v.Id)
            .Select(v => new FeedbackCursoVersaoResponseDto
            {
                Id = v.Id,
                Nota = v.Nota,
                PontosPositivos = v.PontosPositivos,
                PontosMelhoria = v.PontosMelhoria,
                Observacoes = v.Observacoes,
                MotivoDevolucao = v.MotivoDevolucao,
                ValidaDesde = v.ValidaDesde,
                SubstituidaEm = v.SubstituidaEm
            })
            .ToList()
    };

    private static bool MudouConteudo(FeedbackCursoVersao anterior, FeedbackCurso atual) =>
        anterior.Nota != atual.Nota
        || anterior.PontosPositivos != atual.PontosPositivos
        || anterior.PontosMelhoria != atual.PontosMelhoria
        || anterior.Observacoes != atual.Observacoes
        || anterior.MotivoDevolucao != atual.MotivoDevolucao;
}
