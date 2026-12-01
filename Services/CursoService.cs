using Microsoft.EntityFrameworkCore;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

public class CursoService : ICursoService
{
    private readonly PlataformaContext _context;
    private readonly IGenericRepository<Curso> _cursoRepository;
    private readonly IGenericRepository<Coordenador> _coordenadorRepository;
    private readonly INotificacaoService _notificacaoService;
    private readonly ICertificadoService _certificadoService;

    public CursoService(
        PlataformaContext context,
        IGenericRepository<Curso> cursoRepository,
        IGenericRepository<Coordenador> coordenadorRepository,
        INotificacaoService notificacaoService,
        ICertificadoService certificadoService)
    {
        _context = context;
        _cursoRepository = cursoRepository;
        _coordenadorRepository = coordenadorRepository;
        _notificacaoService = notificacaoService;
        _certificadoService = certificadoService;
    }

    public async Task<Curso> CriarCursoAsync(CriarCursoDto dto, int criadoPorId)
    {
        ValidarTitulo(dto.Titulo);
        var modelo = dto.ModeloCurso ?? InferirModeloPorPreco(dto.Preco);
        ValidarPrecoDoModelo(modelo, dto.Preco);

        var novoCurso = new Curso
        {
            Titulo = dto.Titulo.Trim(),
            Descricao = dto.Descricao?.Trim() ?? string.Empty,
            Preco = dto.Preco,
            ModeloCurso = modelo,
            CriadoPor = criadoPorId,
            CodigoRegistro = await GerarCodigoCursoAsync()
        };

        await _cursoRepository.AdicionarAsync(novoCurso);
        await _cursoRepository.SalvarAlteracoesAsync();

        return novoCurso;
    }

    public async Task<Curso> AtualizarCursoAsync(int id, AtualizarCursoDto dto)
    {
        ValidarTitulo(dto.Titulo);

        var curso = await _cursoRepository.ObterPorIdAsync(id)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Teste de fluxos de 27/11: a edicao trocava modelo e preco em qualquer
        // situacao (Pago a venda por R$ 0, "Gratuito" cobrando o aluno,
        // Acompanhado encerrado virando Pago sem passar pela conversao).
        var novoModelo = dto.ModeloCurso ?? curso.ModeloCurso;
        if (novoModelo != curso.ModeloCurso && !curso.EstaEmMontagem())
        {
            throw new InvalidOperationException(
                "O modelo do curso só pode ser trocado enquanto ele está em montagem. Depois de concluído, encerrado ou publicado, use \"Preparar para venda\" para converter.");
        }

        ValidarPrecoDoModelo(novoModelo, dto.Preco);

        curso.Titulo = dto.Titulo.Trim();
        curso.Descricao = dto.Descricao?.Trim() ?? string.Empty;
        curso.Preco = dto.Preco;
        curso.ModeloCurso = novoModelo;

        // 27/11: curso Python ficou travado e "A venda" depois de trocar de
        // Gratuito publicado para Acompanhado. Ver Curso.LimparPublicacao.
        if (curso.ModeloCurso == ModeloCurso.Acompanhado)
        {
            curso.LimparPublicacao();
        }

        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();

        return curso;
    }

    private static ModeloCurso InferirModeloPorPreco(decimal preco) =>
        preco <= 0 ? ModeloCurso.Gratuito : ModeloCurso.PagoPacote;

    // Preco segue o modelo: a cobranca olha so o preco (MatriculaService), entao
    // um "Gratuito" com preco cobraria o aluno e um Pago por R$ 0 sairia de graca.
    private static void ValidarPrecoDoModelo(ModeloCurso modelo, decimal preco)
    {
        if (preco < 0)
        {
            throw new ArgumentException("O preço não pode ser negativo.");
        }

        if (modelo == ModeloCurso.Gratuito && preco > 0)
        {
            throw new ArgumentException("Curso Gratuito tem preço R$ 0. Para cobrar, escolha o modelo Pago.");
        }

        if (modelo == ModeloCurso.PagoPacote && preco <= 0)
        {
            throw new ArgumentException("Curso Pago precisa de um preço maior que zero.");
        }
    }

    public async Task<Curso> ObterCursoPorIdAsync(int id)
    {
        return await _cursoRepository.ObterPorIdAsync(id)
            ?? throw new KeyNotFoundException("Curso não encontrado.");
    }

    public async Task<IEnumerable<Curso>> ListarTodosCursosAsync()
    {
        return await _context.Cursos.AsNoTracking().ToListAsync();
    }

    public async Task<IEnumerable<Curso>> ListarCursosPorProfessorAsync(int professorId)
    {
        return await _context.Cursos
            .Where(curso => _context.ProfessoresCursos.Any(vinculo =>
                vinculo.ProfessorId == professorId &&
                vinculo.CursoId == curso.Id))
            .OrderBy(curso => curso.Titulo)
            .ToListAsync();
    }

    public async Task VincularProfessorAsync(int cursoId, int professorId)
    {
        _ = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        var professorExiste = await _context.Professores.AnyAsync(professor => professor.Id == professorId);
        if (!professorExiste)
        {
            throw new KeyNotFoundException("Professor não encontrado.");
        }

        var jaVinculado = await _context.ProfessoresCursos
            .AnyAsync(vinculo => vinculo.CursoId == cursoId && vinculo.ProfessorId == professorId);
        if (jaVinculado)
        {
            return;
        }

        _context.ProfessoresCursos.Add(new ProfessorCurso { CursoId = cursoId, ProfessorId = professorId });
        await _context.SaveChangesAsync();
    }

    public async Task DesvincularProfessorAsync(int cursoId, int professorId)
    {
        var vinculo = await _context.ProfessoresCursos
            .FirstOrDefaultAsync(item => item.CursoId == cursoId && item.ProfessorId == professorId)
            ?? throw new KeyNotFoundException("Vínculo entre professor e curso não encontrado.");

        _context.ProfessoresCursos.Remove(vinculo);
        await _context.SaveChangesAsync();
    }

    public async Task<IEnumerable<Professor>> ListarProfessoresVinculadosAsync(int cursoId)
    {
        _ = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        return await _context.Professores
            .Where(professor => _context.ProfessoresCursos.Any(vinculo =>
                vinculo.ProfessorId == professor.Id &&
                vinculo.CursoId == cursoId))
            .OrderBy(professor => professor.Nome)
            .ToListAsync();
    }

    public async Task<bool> ProfessorPertenceAoCursoAsync(int professorId, int cursoId)
    {
        return await _context.ProfessoresCursos
            .AnyAsync(vinculo => vinculo.ProfessorId == professorId && vinculo.CursoId == cursoId);
    }

    public async Task AdicionarModuloAsync(int cursoId, Modulo novoModulo)
    {
        ArgumentNullException.ThrowIfNull(novoModulo);

        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado para adicionar o módulo.");

        novoModulo.CodigoRegistro = await GerarCodigoModuloAsync();
        curso.AdicionarModulo(novoModulo);
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();
    }

    public async Task AtribuirCoordenadorAsync(int cursoId, int coordenadorId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        if (coordenadorId == 0)
        {
            curso.RemoverCoordenador();
            _cursoRepository.Atualizar(curso);
            await _cursoRepository.SalvarAlteracoesAsync();
            return;
        }

        var coordenador = await _coordenadorRepository.ObterPorIdAsync(coordenadorId)
            ?? throw new KeyNotFoundException("Coordenador não encontrado.");

        curso.AtribuirCoordenador(coordenador);
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();
    }

    /// <summary>
    /// Trava edicao de conteudo/avaliacao/modulo: qualquer modelo de curso com
    /// EncerradoEm preenchido fica congelado, inclusive um PagoPacote que veio
    /// do fluxo Gratuito->pacote (so volta a editar depois do coordenador
    /// reabrir). Em Gratuito/Acompanhado tambem trava assim que o professor
    /// conclui (ConcluidoPeloProfessorEm), antes mesmo do encerramento - so
    /// volta a editar com "Devolver ao professor" ou reabrindo. Regra
    /// centralizada em <see cref="Curso.AceitaEdicao"/>, a mesma usada pelo
    /// recalculo de progresso (ProgressoAlunoService). Nao confundir com
    /// <see cref="GarantirCursoAbertoParaMatriculaAsync"/>, que tem uma regra
    /// diferente pra matricula nova.
    /// </summary>
    public async Task GarantirCursoAbertoParaEdicaoAsync(int cursoId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        if (curso.AceitaEdicao())
        {
            return;
        }

        // Auditoria de 01/12 (item 2): publicado ou fora de venda so volta a
        // aceitar edicao com reabertura explicita - Pago pelo Admin ("Devolver
        // ao professor"), Gratuito/Acompanhado pelo coordenador.
        var quemReabre = curso.ModeloCurso == ModeloCurso.PagoPacote
            ? "peça ao Admin para devolver o curso ao professor"
            : "peça ao coordenador para reabrir ou devolver o curso";

        if (curso.PublicadoParaVendaEm.HasValue)
        {
            throw new InvalidOperationException(
                curso.ModeloCurso == ModeloCurso.PagoPacote
                    ? "Este curso está publicado para os alunos e o conteúdo está travado. Para alterar, o Admin precisa tirar o curso da venda e devolvê-lo ao professor."
                    : "Este curso está publicado para os alunos e o conteúdo está travado. Para alterar, o Admin precisa tirar o curso do catálogo e o coordenador, reabrir ou devolver o curso.");
        }

        if (curso.RetiradoDaVendaEm.HasValue)
        {
            throw new InvalidOperationException(
                $"Este curso está fora de venda e o conteúdo continua travado. Para alterar, {quemReabre}.");
        }

        if (curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException(
                "Este curso foi encerrado e não aceita mais alterações de conteúdo, avaliações ou módulos.");
        }

        throw new InvalidOperationException(curso.ModeloCurso == ModeloCurso.PagoPacote
            ? "Este curso foi concluído pelo professor e esta aguardando a publicação. Para alterar, peça ao coordenador para devolver o curso."
            : "Este curso foi concluído pelo professor e esta aguardando o encerramento. Para alterar, peça ao coordenador para devolver o curso.");
    }

    /// <summary>
    /// Trava matricula nova: so bloqueia Gratuito/Acompanhado encerrados. Um
    /// PagoPacote nunca bloqueia aqui — "so compra o que esta a venda" e regra
    /// separada (ver venda/publicar), independente do conteudo estar travado.
    /// </summary>
    public async Task GarantirCursoAbertoParaMatriculaAsync(int cursoId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Pacote 7 (decisao D3): Acompanhado recusa depois de encerrado;
        // Gratuito so aceita publicado (no catalogo). O Pago tem a checagem
        // propria na compra (MatriculaService.ComprarCursoAsync).
        if (curso.ModeloCurso == ModeloCurso.Acompanhado && curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException(
                "Este curso foi encerrado e não aceita mais inscrições novas.");
        }

        if (curso.ModeloCurso == ModeloCurso.Gratuito && !curso.PublicadoParaVendaEm.HasValue)
        {
            throw new InvalidOperationException("Este curso não está disponível no momento.");
        }
    }

    public async Task ConcluirCursoComoProfessorAsync(int cursoId, int professorId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Pacote 7: o Pago criado direto tambem e concluido pelo professor
        // (vai direto ao Admin, "Pronto para publicar", decisao D11) - so
        // enquanto nao estiver publicado nem encerrado.
        var ehPago = curso.ModeloCurso == ModeloCurso.PagoPacote;
        if (ehPago && (curso.PublicadoParaVendaEm.HasValue || curso.EncerradoEm.HasValue))
        {
            throw new InvalidOperationException("Este curso já está publicado ou encerrado e não pode ser concluído de novo.");
        }

        if (!await ProfessorPertenceAoCursoAsync(professorId, cursoId))
        {
            throw new InvalidOperationException("O professor informado não está vinculado a este curso.");
        }

        // Decisao D9 da auditoria de 26/11: sem coordenador ninguem encerra
        // o curso depois (o Admin nao encerra), entao ele ficaria parado.
        // O Pago nao passa pelo coordenador (D11).
        if (!ehPago && !curso.CoordenadorId.HasValue)
        {
            throw new InvalidOperationException(
                "Este curso ainda não tem coordenador. Peça ao Admin para atribuir um coordenador antes de concluir.");
        }

        if (curso.ConcluidoPeloProfessorEm.HasValue)
        {
            throw new InvalidOperationException("Este curso já foi marcado como concluído pelo professor.");
        }

        curso.ConcluirPeloProfessor(professorId);
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();

        if (ehPago)
        {
            var adminIds = await _context.Admins.AsNoTracking().Select(admin => admin.Id).ToListAsync();
            foreach (var adminId in adminIds)
            {
                await _notificacaoService.NotificarAsync(
                    adminId,
                    "Curso pronto para publicar",
                    $"O professor concluiu o curso \"{curso.Titulo}\". Confira o preço e coloque a venda quando estiver pronto.",
                    TipoNotificacao.CursoConcluidoPeloProfessor,
                    $"/app/cursos/{cursoId}");
            }

            return;
        }

        if (curso.CoordenadorId.HasValue)
        {
            await _notificacaoService.NotificarAsync(
                curso.CoordenadorId.Value,
                "Curso pronto para encerramento",
                $"O professor concluiu o curso \"{curso.Titulo}\". Revise e encerre quando estiver pronto pra liberar os certificados.",
                TipoNotificacao.CursoConcluidoPeloProfessor,
                "/app/cursos");
        }
    }

    public async Task EncerrarCursoAsync(int cursoId, int coordenadorId, AvaliacaoCursoCoordenadorDto? avaliacao = null)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Pacote 7 (decisao D11): so Acompanhado e Gratuito passam pelo
        // encerramento do coordenador. O Pago concluido vai direto ao Admin
        // (publicar), e reabrir um Pago desfaz a conclusao.
        var modeloAceito = curso.ModeloCurso == ModeloCurso.Acompanhado
            || curso.ModeloCurso == ModeloCurso.Gratuito;

        if (!modeloAceito)
        {
            throw new InvalidOperationException("Este curso não pode ser encerrado.");
        }

        if (curso.CoordenadorId != coordenadorId)
        {
            throw new InvalidOperationException("Apenas o coordenador responsável por este curso pode encerrá-lo.");
        }

        if (!curso.ConcluidoPeloProfessorEm.HasValue)
        {
            throw new InvalidOperationException("O professor ainda não concluiu este curso.");
        }

        if (curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException("Este curso já está encerrado.");
        }

        // Item 1 da auditoria de 28/11: avaliacao opcional do coordenador para
        // o professor. Validada antes de abrir a transacao (nota fora de 0-10
        // ou texto sem nota recusa o encerramento inteiro) e gravada no mesmo
        // SaveChanges do encerramento.
        var feedback = FeedbackCurso.Criar(
            cursoId,
            coordenadorId,
            MomentoFeedbackCurso.Encerramento,
            avaliacao?.Nota,
            avaliacao?.PontosPositivos,
            avaliacao?.PontosMelhoria,
            avaliacao?.Observacoes,
            motivoDevolucao: null);

        await using var transaction = await _context.Database.BeginTransactionAsync();

        curso.Encerrar(coordenadorId);
        _cursoRepository.Atualizar(curso);
        if (feedback is not null)
        {
            _context.FeedbacksCurso.Add(feedback);
        }
        await _cursoRepository.SalvarAlteracoesAsync();

        if (curso.ModeloCurso == ModeloCurso.Acompanhado)
        {
            // Curso Acompanhado: o aluno nunca pede o certificado - o encerramento
            // e o gatilho da emissao automatica pra quem ja cumpre os requisitos
            // (ver ICertificadoService.EmitirCertificadosDoCursoAsync). Na mesma
            // transacao do encerramento pra nao sobrar curso encerrado sem
            // certificados se a emissao falhar no meio do caminho. Gratuito e
            // PagoPacote nao emitem em lote aqui — certificado deles segue a
            // regra normal de pendencias (ICertificadoService.ObterPendenciasAsync).
            await _certificadoService.EmitirCertificadosDoCursoAsync(cursoId);
        }

        await transaction.CommitAsync();

        // Fora da transacao (mesmo padrao do aviso ao coordenador em
        // ConcluirCursoComoProfessorAsync): falha ao notificar nao pode desfazer
        // o encerramento. Link abre o curso especifico, nao a lista.
        var adminIds = await _context.Admins.AsNoTracking().Select(admin => admin.Id).ToListAsync();
        foreach (var adminId in adminIds)
        {
            await _notificacaoService.NotificarAsync(
                adminId,
                "Curso encerrado",
                $"O curso \"{curso.Titulo}\" foi encerrado.",
                TipoNotificacao.CursoEncerrado,
                $"/app/cursos/{cursoId}");
        }

        // Item 3 da auditoria de 28/11 (decisao G.4): os alunos que ficaram
        // SEM certificado no encerramento recebem "Curso encerrado" com o que
        // falta - quem ganhou o certificado ja foi avisado por "Certificado
        // emitido" (CertificadoService). Quando a pendencia for resolvida, a
        // emissao automatica continua valendo (TentarEmitirAutomaticamenteAsync).
        var alunosSemCertificado = await _certificadoService.ListarAlunosSemCertificadoDoCursoAsync(cursoId);
        foreach (var aluno in alunosSemCertificado)
        {
            await _notificacaoService.NotificarAsync(
                aluno.AlunoId,
                "Curso encerrado",
                $"O curso \"{curso.Titulo}\" foi encerrado. Para receber o certificado: {aluno.Pendencia}",
                TipoNotificacao.CursoEncerrado,
                $"/app/conteudos/{cursoId}");
        }

        if (feedback is not null)
        {
            await NotificarProfessoresDoCursoAsync(
                cursoId,
                "Avaliação do coordenador",
                $"O coordenador encerrou o curso \"{curso.Titulo}\" e deixou uma avaliação para você. Veja na tela do curso.",
                TipoNotificacao.FeedbackCoordenador);
        }
    }

    public async Task ReabrirCursoAsync(int cursoId, int coordenadorId, string? motivo = null)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        if (curso.CoordenadorId != coordenadorId)
        {
            throw new InvalidOperationException("Apenas o coordenador responsável por este curso pode reabri-lo.");
        }

        if (!curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException("Este curso não está encerrado.");
        }

        // Correcao Adendo 2 item 1: um pacote que os alunos ja estao comprando
        // nao pode ser reaberto por baixo dos pes deles - o Admin precisa
        // tirar da venda primeiro (PublicarParaVendaAsync/DespublicarDaVendaAsync).
        if (curso.PublicadoParaVendaEm.HasValue)
        {
            throw new InvalidOperationException("Tire o curso da venda/do catálogo antes de reabrir.");
        }

        // Gratuito/Acompanhado: reabrir tambem devolve ao professor - sem isso
        // o curso voltaria "Aguardando encerramento" para sempre (ConcluidoPeloProfessorEm
        // continuaria preenchido) e o professor nunca conseguiria concluir de
        // novo. Pacote (inclusive vindo do fluxo Gratuito->pacote) nao tem essa
        // devolucao - so o EncerradoEm volta, como sempre.
        // Pacote 7: vale tambem pro Pago (pacote convertido), senao a marca
        // de conclusao deixaria o curso travado depois de reaberto.
        var desfazConclusaoAoReabrir = true;

        var motivoTratado = string.IsNullOrWhiteSpace(motivo) ? null : motivo.Trim();
        if (motivoTratado is { Length: > FeedbackCurso.TamanhoMaximoTexto })
        {
            throw new ArgumentException($"O motivo deve ter no máximo {FeedbackCurso.TamanhoMaximoTexto} caracteres.");
        }

        curso.Reabrir();
        if (desfazConclusaoAoReabrir)
        {
            curso.DesfazerConclusao();
        }

        _cursoRepository.Atualizar(curso);
        // Auditoria de 01/12 (item 6): a reabertura fica no historico (antes
        // so ia a notificacao) - e o que mostra o selo "Reaberto pelo
        // coordenador" no curso do professor.
        var registro = FeedbackCurso.Criar(curso.Id, coordenadorId, MomentoFeedbackCurso.Reabertura, null, null, null, null, motivoTratado);
        if (registro is not null)
        {
            _context.FeedbacksCurso.Add(registro);
        }
        await _cursoRepository.SalvarAlteracoesAsync();

        if (desfazConclusaoAoReabrir)
        {
            await NotificarProfessoresDoCursoAsync(
                cursoId,
                "Curso reaberto para ajustes",
                motivoTratado is null
                    ? $"O curso \"{curso.Titulo}\" foi reaberto e volta a aceitar ajustes. Conclua novamente quando terminar."
                    : $"O curso \"{curso.Titulo}\" foi reaberto e volta a aceitar ajustes. Veja o motivo na tela do curso.");
        }
    }

    /// <summary>
    /// "Devolver" desfaz ConcluidoPeloProfessorEm sem passar por Encerrar -
    /// destrava a edicao e devolve o curso pra "Em andamento" direto de
    /// "Aguardando encerramento", sem o coordenador precisar encerrar e
    /// reabrir so pra isso. So Gratuito/Acompanhado tem esse ciclo; pacote
    /// nao tem conclusao de professor "em andamento" pra devolver.
    /// </summary>
    public async Task DevolverAoProfessorAsync(int cursoId, int coordenadorId, string? motivo, AvaliacaoCursoCoordenadorDto? avaliacao = null)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        if (curso.PublicadoParaVendaEm.HasValue)
        {
            throw new InvalidOperationException("Tire o curso da venda/do catálogo antes de devolver ao professor.");
        }

        if (curso.CoordenadorId != coordenadorId)
        {
            throw new InvalidOperationException("Apenas o coordenador responsável por este curso pode devolvê-lo ao professor.");
        }

        if (curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException("Este curso já foi encerrado. Reabra o curso em vez de devolvê-lo.");
        }

        if (!curso.ConcluidoPeloProfessorEm.HasValue)
        {
            throw new InvalidOperationException("Este curso ainda não foi concluído pelo professor.");
        }

        await ConcluirDevolucaoAsync(curso, motivo, coordenadorId, avaliacao);
    }

    /// <summary>
    /// Teste de fluxos de 27/11: o Pago nao passa pelo coordenador (D11) e pode
    /// nem ter um (D12). Concluido e tirado da venda, ninguem conseguia devolve-lo
    /// ao professor - o Admin passa a poder, so para curso Pago.
    /// </summary>
    public async Task DevolverPagoAoProfessorComoAdminAsync(int cursoId, string? motivo, int? adminId = null)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        if (curso.ModeloCurso != ModeloCurso.PagoPacote)
        {
            throw new InvalidOperationException("O Admin devolve ao professor só curso Pago. Acompanhado e Gratuito são devolvidos pelo coordenador.");
        }

        if (curso.PublicadoParaVendaEm.HasValue)
        {
            throw new InvalidOperationException("Tire o curso da venda antes de devolver ao professor.");
        }

        if (curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException("Este curso está encerrado. Ele precisa ser reaberto em vez de devolvido.");
        }

        if (!curso.ConcluidoPeloProfessorEm.HasValue)
        {
            throw new InvalidOperationException("Este curso ainda não foi concluído pelo professor.");
        }

        // O Admin so devolve o Pago com motivo (sem nota): o curso Pago nao
        // passa pelo coordenador.
        await ConcluirDevolucaoAsync(curso, motivo, adminId, avaliacao: null);
    }

    /// <summary>
    /// Item 1 da auditoria de 28/11: o motivo (e a avaliacao opcional do
    /// coordenador) agora e GRAVADO em FeedbackCurso, no mesmo SaveChanges da
    /// devolucao. Antes o motivo so ia no texto da notificacao, e um motivo
    /// longo estourava os 500 caracteres de Notificacao.Mensagem - a
    /// notificacao falhava em silencio e o professor ficava sem aviso. A
    /// notificacao agora e curta e manda ver o motivo na tela do curso.
    /// </summary>
    private async Task ConcluirDevolucaoAsync(Curso curso, string? motivo, int? autorId, AvaliacaoCursoCoordenadorDto? avaliacao)
    {
        var motivoTratado = string.IsNullOrWhiteSpace(motivo) ? null : motivo.Trim();
        if (motivoTratado is { Length: > FeedbackCurso.TamanhoMaximoTexto })
        {
            throw new ArgumentException($"O motivo deve ter no máximo {FeedbackCurso.TamanhoMaximoTexto} caracteres.");
        }

        var feedback = autorId.HasValue
            ? FeedbackCurso.Criar(
                curso.Id,
                autorId.Value,
                MomentoFeedbackCurso.Devolucao,
                avaliacao?.Nota,
                avaliacao?.PontosPositivos,
                avaliacao?.PontosMelhoria,
                avaliacao?.Observacoes,
                motivoTratado)
            : null;

        curso.DesfazerConclusao();
        _cursoRepository.Atualizar(curso);
        if (feedback is not null)
        {
            _context.FeedbacksCurso.Add(feedback);
        }
        await _cursoRepository.SalvarAlteracoesAsync();

        string mensagem;
        if (feedback is null)
        {
            mensagem = motivoTratado is null
                ? $"O curso \"{curso.Titulo}\" foi devolvido para ajustes."
                : $"O curso \"{curso.Titulo}\" foi devolvido para ajustes. Veja o motivo na tela do curso.";
        }
        else
        {
            var oQueVer = (feedback.MotivoDevolucao is not null, feedback.TemAvaliacao) switch
            {
                (true, true) => "o motivo e a avaliação do coordenador",
                (false, true) => "a avaliação do coordenador",
                _ => "o motivo"
            };
            mensagem = $"O curso \"{curso.Titulo}\" foi devolvido para ajustes. Veja {oQueVer} na tela do curso.";
        }

        await NotificarProfessoresDoCursoAsync(curso.Id, "Curso devolvido para ajustes", mensagem);
    }

    // Item 1 da auditoria de 28/11: o link ia para /app/cursos/{id}, que nao
    // existe no menu do professor (o "Cursos" dele e a secao "conteudos").
    private async Task NotificarProfessoresDoCursoAsync(
        int cursoId,
        string titulo,
        string mensagem,
        TipoNotificacao tipo = TipoNotificacao.CursoDevolvidoAoProfessor)
    {
        var professorIds = await _context.ProfessoresCursos
            .Where(vinculo => vinculo.CursoId == cursoId)
            .Select(vinculo => vinculo.ProfessorId)
            .ToListAsync();

        foreach (var professorId in professorIds)
        {
            await _notificacaoService.NotificarAsync(
                professorId,
                titulo,
                mensagem,
                tipo,
                $"/app/conteudos/{cursoId}");
        }
    }

    /// <summary>
    /// Transforma um Gratuito-encerrado em pacote pago (ou edita preco/descricao
    /// de um pacote ja existente) - metadado do curso, nao conteudo, entao nao e
    /// bloqueado pelo "travado" (GarantirCursoAbertoParaEdicaoAsync). Nao toca
    /// EncerradoEm/ConcluidoPeloProfessorEm nem publica a venda.
    /// </summary>
    public async Task<Curso> DefinirPacoteAsync(int cursoId, AtualizarPacoteCursoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Pacote 8 da auditoria de 26/11 (D1, D4, D8b): Acompanhado e Gratuito
        // ENCERRADOS viram Pago ou Gratuito; um Pago so edita preco/descricao.
        var destino = dto.ModeloDestino ?? ModeloCurso.PagoPacote;
        if (destino == ModeloCurso.Acompanhado)
        {
            throw new InvalidOperationException("Um curso só pode ser convertido em Pago ou Gratuito.");
        }

        if (curso.ModeloCurso == ModeloCurso.PagoPacote)
        {
            if (destino != ModeloCurso.PagoPacote)
            {
                throw new InvalidOperationException("Um pacote pago não pode ser convertido em Gratuito.");
            }

            GarantirPrecoDoPacote(dto.Preco);
            curso.Preco = dto.Preco;
        }
        else
        {
            if (!curso.EncerradoEm.HasValue)
            {
                throw new InvalidOperationException(
                    "Somente um curso Acompanhado ou Gratuito encerrado pode ser convertido em Pago ou Gratuito.");
            }

            // Pacote 7: um Gratuito no catalogo viraria Pago "a venda" na hora.
            if (curso.PublicadoParaVendaEm.HasValue)
            {
                throw new InvalidOperationException("Tire o curso do catálogo antes de convertê-lo em pacote pago.");
            }

            if (destino != curso.ModeloCurso)
            {
                if (destino == ModeloCurso.PagoPacote)
                {
                    GarantirPrecoDoPacote(dto.Preco);
                }

                await GarantirSemQuestaoDissertativaAsync(cursoId);
                curso.ConverterPara(destino, destino == ModeloCurso.PagoPacote ? dto.Preco : 0m);
            }
        }

        if (dto.Descricao is not null)
        {
            curso.Descricao = dto.Descricao.Trim();
        }

        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();

        return curso;
    }

    private static void GarantirPrecoDoPacote(decimal preco)
    {
        if (preco <= 0)
        {
            throw new ArgumentException("O preço do pacote deve ser maior que zero.");
        }
    }

    /// <summary>
    /// Decisao D8b: dissertativa precisa de correcao, e curso convertido nao
    /// tem professor acompanhando. Ate a correcao pela IA existir (D8), so
    /// converte curso com avaliacoes publicadas 100% objetivas.
    /// </summary>
    private async Task GarantirSemQuestaoDissertativaAsync(int cursoId)
    {
        var temDissertativa = await _context.QuestoesPublicadas.AnyAsync(questao =>
            questao.TipoQuestao == TipoQuestao.Dissertativa &&
            _context.Avaliacoes.Any(avaliacao =>
                avaliacao.Id == questao.AvaliacaoId &&
                avaliacao.CursoId == cursoId &&
                avaliacao.StatusPublicacao == StatusPublicacao.Publicado));

        if (temDissertativa)
        {
            throw new InvalidOperationException(
                "Este curso tem questão dissertativa em avaliação publicada. Enquanto a correção automática não existir, só cursos com questões objetivas podem ser convertidos.");
        }
    }

    public async Task PublicarParaVendaAsync(int cursoId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        // Pacote 7 da auditoria de 26/11 (regra de 25/11 + D2/D3/D11):
        // Gratuito e Pago so chegam ao aluno completos.
        if (curso.ModeloCurso == ModeloCurso.Acompanhado)
        {
            throw new InvalidOperationException("Curso acompanhado não usa publicação. Depois de encerrado, ele pode ser convertido em Pago ou Gratuito.");
        }

        if (curso.PublicadoParaVendaEm.HasValue)
        {
            return;
        }

        if (curso.ModeloCurso == ModeloCurso.Gratuito && !curso.EncerradoEm.HasValue)
        {
            throw new InvalidOperationException("O professor precisa concluir e o coordenador precisa encerrar o curso antes de publicar.");
        }

        if (curso.ModeloCurso == ModeloCurso.PagoPacote)
        {
            if (curso.Preco <= 0)
            {
                throw new InvalidOperationException("Defina um preço maior que zero antes de publicar o pacote para venda.");
            }

            if (!curso.ConcluidoPeloProfessorEm.HasValue)
            {
                throw new InvalidOperationException("O professor precisa concluir o curso antes de publicar.");
            }
        }

        var temConteudoPublicado = await _context.ConteudosDidaticos.AnyAsync(conteudo =>
            conteudo.CursoId == cursoId &&
            conteudo.StatusPublicacao == StatusPublicacao.Publicado &&
            conteudo.ExcluidoEm == null);
        if (!temConteudoPublicado)
        {
            throw new InvalidOperationException("Publique pelo menos um conteúdo antes de colocar o curso no catálogo.");
        }

        curso.PublicarParaVenda();
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();
    }

    public async Task<Curso> DefinirDestaqueAsync(int cursoId, bool emDestaque)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        curso.DefinirDestaque(emDestaque);
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();
        return curso;
    }

    public async Task DespublicarDaVendaAsync(int cursoId)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        curso.DespublicarDaVenda();
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();
    }

    public async Task<Curso> DefinirImagemAsync(int cursoId, string imagemUrl)
    {
        var curso = await _cursoRepository.ObterPorIdAsync(cursoId)
            ?? throw new KeyNotFoundException("Curso não encontrado.");

        curso.ImagemUrl = imagemUrl;
        _cursoRepository.Atualizar(curso);
        await _cursoRepository.SalvarAlteracoesAsync();

        return curso;
    }

    private static void ValidarTitulo(string titulo)
    {
        if (string.IsNullOrWhiteSpace(titulo))
        {
            throw new ArgumentException("O título do curso é obrigatório.");
        }
    }

    private Task<string> GerarCodigoCursoAsync() =>
        CodigoRegistroGenerator.GerarCodigoUnicoAsync(
            CodigoRegistroGenerator.GerarCurso,
            codigo => _context.Cursos.AnyAsync(curso => curso.CodigoRegistro == codigo),
            "o curso");

    private Task<string> GerarCodigoModuloAsync() =>
        CodigoRegistroGenerator.GerarCodigoUnicoAsync(
            CodigoRegistroGenerator.GerarModulo,
            codigo => _context.Modulos.AnyAsync(modulo => modulo.CodigoRegistro == codigo),
            "o modulo");
}
