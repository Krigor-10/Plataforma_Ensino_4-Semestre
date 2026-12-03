using System.Net;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

public class AvaliacaoService : IAvaliacaoService
{
    // Decisao de 27/11: por enquanto so questoes objetivas. Ainda nao existe
    // correcao manual de dissertativa (a tentativa ficaria "aguardando correcao"
    // para sempre), entao nenhuma dissertativa nova e criada nem publicada. As
    // avaliacoes ja publicadas com dissertativa continuam como estao.
    public const string MensagemSomenteQuestoesObjetivas =
        "Por enquanto a plataforma aceita apenas questoes objetivas (multipla escolha, verdadeiro/falso ou afirmativas combinadas).";

    private readonly PlataformaContext _context;
    private readonly IProgressoAlunoService _progressoAlunoService;
    private readonly INotificacaoService _notificacaoService;
    private readonly IAcessoAcademicoService _acessoAcademicoService;
    private readonly IArmazenamentoArquivoService _armazenamentoService;
    private readonly IExtratorTextoMaterialService _extratorTextoService;
    private readonly IAvaliacaoIAService _avaliacaoIAService;
    private readonly ICursoService _cursoService;

    public AvaliacaoService(
        PlataformaContext context,
        IProgressoAlunoService progressoAlunoService,
        INotificacaoService notificacaoService,
        IAcessoAcademicoService acessoAcademicoService,
        IArmazenamentoArquivoService armazenamentoService,
        IExtratorTextoMaterialService extratorTextoService,
        IAvaliacaoIAService avaliacaoIAService,
        ICursoService cursoService)
    {
        _context = context;
        _progressoAlunoService = progressoAlunoService;
        _notificacaoService = notificacaoService;
        _acessoAcademicoService = acessoAcademicoService;
        _armazenamentoService = armazenamentoService;
        _extratorTextoService = extratorTextoService;
        _avaliacaoIAService = avaliacaoIAService;
        _cursoService = cursoService;
    }

    public async Task<IEnumerable<Avaliacao>> ListarAvaliacoesPorProfessorAsync(int professorId)
    {
        await ValidarProfessorAsync(professorId);

        return await _context.Avaliacoes
            .AsNoTracking()
            .Where(avaliacao => avaliacao.ProfessorAutorId == professorId)
            .Include(avaliacao => avaliacao.Turma)
            .Include(avaliacao => avaliacao.Modulo)
                .ThenInclude(modulo => modulo!.Curso)
            .Include(avaliacao => avaliacao.ConteudoDidatico)
            .Include(avaliacao => avaliacao.Questoes)
            .OrderBy(avaliacao => avaliacao.Turma!.NomeTurma)
            .ThenBy(avaliacao => avaliacao.Modulo != null ? avaliacao.Modulo.Titulo : string.Empty)
            .ThenBy(avaliacao => avaliacao.DataAbertura ?? avaliacao.CriadoEm)
            .ThenBy(avaliacao => avaliacao.Titulo)
            .ToListAsync();
    }

    public async Task<IEnumerable<AvaliacaoAlunoResponseDto>> ListarAvaliacoesPorAlunoAsync(int alunoId)
    {
        await ValidarAlunoAsync(alunoId);

        var matriculas = await _context.Matriculas
            .AsNoTracking()
            .Include(matricula => matricula.Curso)
            .Where(matricula =>
                matricula.AlunoId == alunoId &&
                matricula.Status == StatusMatricula.Aprovada)
            .ToListAsync();

        if (matriculas.Count == 0)
        {
            return Enumerable.Empty<AvaliacaoAlunoResponseDto>();
        }

        // Cursos pagos (na matricula, nao no curso ao vivo) so entram na lista
        // com pagamento confirmado — ver AcessoAcademicoService.MatriculaTemAcessoLiberado.
        var matriculaIdsComPagamentoConfirmado = await _context.Pagamentos
            .Where(pagamento => pagamento.Status == StatusPagamento.Pago)
            .Select(pagamento => pagamento.MatriculaId)
            .ToListAsync();

        matriculas = matriculas
            .Where(matricula => AcessoAcademicoService.MatriculaTemAcessoLiberado(
                matricula, matriculaIdsComPagamentoConfirmado.Contains(matricula.Id)))
            .ToList();

        if (matriculas.Count == 0)
        {
            return Enumerable.Empty<AvaliacaoAlunoResponseDto>();
        }

        var cursoIds = matriculas.Select(matricula => matricula.CursoId).Distinct().ToList();
        var matriculaPorCursoId = matriculas
            .GroupBy(matricula => matricula.CursoId)
            .ToDictionary(grupo => grupo.Key, grupo => grupo.First().Id);
        // Reserva pro CursoTitulo quando a avaliacao nao tem Modulo (prova/
        // exercicio final do curso, sem Modulo.Curso pra navegar) - as
        // matriculas acima ja vem com .Include(Curso), sem consulta extra.
        var tituloCursoPorId = matriculas
            .GroupBy(matricula => matricula.CursoId)
            .ToDictionary(grupo => grupo.Key, grupo => grupo.First().Curso?.Titulo ?? string.Empty);
        var matriculaIds = matriculas.Select(matricula => matricula.Id).ToList();

        var tentativas = await _context.TentativasAvaliacao
            .AsNoTracking()
            .Where(tentativa => matriculaIds.Contains(tentativa.MatriculaId))
            .ToListAsync();
        var tentativasPorAvaliacao = tentativas
            .GroupBy(tentativa => tentativa.AvaliacaoId)
            .ToDictionary(grupo => grupo.Key, grupo => grupo.OrderBy(item => item.NumeroTentativa).ToList());

        // Tentativa extra paga (30/11): extras compradas somam no limite de
        // tentativas so desse aluno; o preco unico vai junto pro botao.
        var extrasPorAvaliacao = await _context.TentativasExtrasCompradas
            .AsNoTracking()
            .Where(extra => matriculaIds.Contains(extra.MatriculaId))
            .GroupBy(extra => extra.AvaliacaoId)
            .Select(grupo => new { AvaliacaoId = grupo.Key, Quantidade = grupo.Count() })
            .ToDictionaryAsync(item => item.AvaliacaoId, item => item.Quantidade);
        var precoTentativaExtra = await TentativaExtraService.ObterPrecoAtualAsync(_context);

        var avaliacoes = await _context.Avaliacoes
            .AsNoTracking()
            .Where(avaliacao =>
                avaliacao.StatusPublicacao == StatusPublicacao.Publicado &&
                cursoIds.Contains(avaliacao.CursoId) &&
                // Defesa pra dados antigos: avaliacao publicada sem nenhuma
                // questao e tratada como se nao estivesse publicada pro aluno
                // (achado da auditoria de progresso - a brecha na criacao ja
                // foi fechada em CriarAvaliacaoAsync).
                avaliacao.Questoes.Count > 0)
            .Include(avaliacao => avaliacao.Turma)
            .Include(avaliacao => avaliacao.Modulo)
                .ThenInclude(modulo => modulo!.Curso)
            .Include(avaliacao => avaliacao.ConteudoDidatico)
            .Include(avaliacao => avaliacao.Questoes)
            .OrderBy(avaliacao => avaliacao.DataAbertura ?? avaliacao.PublicadoEm ?? avaliacao.CriadoEm)
            .ThenBy(avaliacao => avaliacao.Turma!.NomeTurma)
            .ThenBy(avaliacao => avaliacao.Modulo != null ? avaliacao.Modulo.Titulo : string.Empty)
            .ThenBy(avaliacao => avaliacao.Titulo)
            .ToListAsync();

        // Cache por matricula pra nao recalcular a liberacao de progresso uma
        // vez pra cada avaliacao do mesmo curso.
        var liberacaoPorMatriculaId = new Dictionary<int, LiberacaoAvaliacoesInfo>();

        async Task<LiberacaoAvaliacoesInfo> ObterLiberacaoCacheadaAsync(int matriculaId)
        {
            if (!liberacaoPorMatriculaId.TryGetValue(matriculaId, out var liberacao))
            {
                liberacao = await _progressoAlunoService.ObterLiberacaoAvaliacoesAsync(matriculaId);
                liberacaoPorMatriculaId[matriculaId] = liberacao;
            }
            return liberacao;
        }

        var resultado = new List<AvaliacaoAlunoResponseDto>();
        foreach (var avaliacao in avaliacoes)
        {
            var matriculaId = matriculaPorCursoId[avaliacao.CursoId];
            var liberacao = await ObterLiberacaoCacheadaAsync(matriculaId);
            var progressoLiberado = AvaliacaoLiberadaPorProgresso(avaliacao, liberacao);

            resultado.Add(MapAvaliacaoAluno(
                avaliacao,
                matriculaId,
                tentativasPorAvaliacao.TryGetValue(avaliacao.Id, out var tentativasAvaliacao)
                    ? tentativasAvaliacao
                    : new List<TentativaAvaliacao>(),
                progressoLiberado,
                tituloCursoPorId.GetValueOrDefault(avaliacao.CursoId, string.Empty),
                extrasPorAvaliacao.GetValueOrDefault(avaliacao.Id, 0),
                precoTentativaExtra));
        }

        return resultado;
    }

    public async Task<Avaliacao> ObterAvaliacaoPorProfessorAsync(int id, int professorId)
    {
        await ValidarProfessorAsync(professorId);

        var avaliacao = await ObterDetalheAsync(id)
            ?? throw new KeyNotFoundException("Avaliação não encontrada.");

        if (avaliacao.ProfessorAutorId != professorId)
        {
            throw new KeyNotFoundException("Avaliação não encontrada.");
        }

        return avaliacao;
    }

    // Item 4 da auditoria de 28/11: a mensagem falava "quiz" ate numa Prova.
    private static string MensagemPublicarSemQuestao(TipoAvaliacao tipo) =>
        tipo == TipoAvaliacao.Quiz
            ? "Adicione ao menos uma questao antes de publicar o quiz."
            : "Adicione ao menos uma questao antes de publicar a avaliacao.";

    public async Task<Avaliacao> CriarAvaliacaoAsync(int professorId, CriarAvaliacaoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        await ValidarProfessorAsync(professorId);
        var modulo = await ValidarModuloAsync(dto.ModuloId, dto.TipoAvaliacao);
        var cursoId = await ValidarCursoDaAvaliacaoAsync(professorId, dto.CursoId, modulo);
        var material = await ValidarMaterialAsync(dto.ConteudoDidaticoId, modulo);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(cursoId);

        // Nenhuma avaliacao nasce com questao - criar ja Publicada sempre
        // resultaria numa avaliacao vazia e publicada (achado da auditoria de
        // progresso: 4 quizzes assim foram encontrados em producao). Mesma
        // mensagem do bloqueio em AtualizarAvaliacaoAsync.
        if (dto.StatusPublicacao == StatusPublicacao.Publicado)
        {
            throw new InvalidOperationException(MensagemPublicarSemQuestao(dto.TipoAvaliacao));
        }

        var avaliacao = new Avaliacao
        {
            ModuloId = modulo?.Id,
            ConteudoDidaticoId = material?.Id
        };
        avaliacao.DefinirAutor(professorId);
        avaliacao.DefinirCurso(cursoId);

        AplicarDados(avaliacao, dto);

        await _context.Avaliacoes.AddAsync(avaliacao);
        await _context.SaveChangesAsync();
        await _progressoAlunoService.RecalcularProgressoDoCursoAsync(cursoId);

        return await ObterDetalheAsync(avaliacao.Id) ?? avaliacao;
    }

    public async Task<Avaliacao> AtualizarAvaliacaoAsync(int id, int professorId, AtualizarAvaliacaoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var avaliacao = await ObterAvaliacaoPorProfessorAsync(id, professorId);
        var modulo = await ValidarModuloAsync(dto.ModuloId, dto.TipoAvaliacao);
        var cursoId = await ValidarCursoDaAvaliacaoAsync(professorId, dto.CursoId, modulo);
        var material = await ValidarMaterialAsync(dto.ConteudoDidaticoId, modulo);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(cursoId);

        // Mesmo bloqueio da criacao (CriarAvaliacaoAsync): sem questao nao publica.
        // E por aqui que passam o "Publicar" do menu, o do lote e a troca de
        // status na etapa "Dados gerais" do assistente.
        if (dto.StatusPublicacao == StatusPublicacao.Publicado && avaliacao.Questoes.Count == 0)
        {
            throw new InvalidOperationException(MensagemPublicarSemQuestao(dto.TipoAvaliacao));
        }

        // So na passagem para Publicado: uma avaliacao que ja estava publicada com
        // dissertativa (antes de 27/11) continua editavel e publicada.
        if (dto.StatusPublicacao == StatusPublicacao.Publicado &&
            avaliacao.StatusPublicacao != StatusPublicacao.Publicado &&
            avaliacao.Questoes.Any(questao => questao.TipoQuestao == TipoQuestao.Dissertativa))
        {
            throw new InvalidOperationException(
                "Esta avaliação tem questão dissertativa. Troque por uma questão objetiva ou remova-a antes de publicar. " + MensagemSomenteQuestoesObjetivas);
        }

        var estavaPublicada = avaliacao.StatusPublicacao == StatusPublicacao.Publicado;

        avaliacao.ModuloId = modulo?.Id;
        avaliacao.ConteudoDidaticoId = material?.Id;
        avaliacao.DefinirCurso(cursoId);
        AplicarDados(avaliacao, dto);

        _context.Avaliacoes.Update(avaliacao);
        await _context.SaveChangesAsync();
        await _progressoAlunoService.RecalcularProgressoDoCursoAsync(cursoId);

        // Item 3 da auditoria de 28/11 (decisao G.3): so Prova/Exercicio
        // avisa os alunos ao passar para Publicado - quiz e parte do modulo.
        if (!estavaPublicada &&
            avaliacao.StatusPublicacao == StatusPublicacao.Publicado &&
            avaliacao.TipoAvaliacao != TipoAvaliacao.Quiz)
        {
            await NotificarAvaliacaoPublicadaAsync(avaliacao);
        }

        return await ObterDetalheAsync(id) ?? avaliacao;
    }

    private async Task NotificarAvaliacaoPublicadaAsync(Avaliacao avaliacao)
    {
        var tituloCurso = await _context.Cursos
            .AsNoTracking()
            .Where(curso => curso.Id == avaliacao.CursoId)
            .Select(curso => curso.Titulo)
            .FirstOrDefaultAsync() ?? "seu curso";

        var alunoIds = await _context.Matriculas
            .AsNoTracking()
            .Where(matricula => matricula.CursoId == avaliacao.CursoId && matricula.Status == StatusMatricula.Aprovada)
            .Select(matricula => matricula.AlunoId)
            .Distinct()
            .ToListAsync();

        if (alunoIds.Count == 0)
        {
            return;
        }

        await _notificacaoService.NotificarVariosAsync(
            alunoIds,
            "Nova avaliação publicada",
            $"A avaliação \"{avaliacao.Titulo}\" foi publicada no curso \"{tituloCurso}\".",
            TipoNotificacao.AvaliacaoPublicada,
            $"/app/avaliacoes/{avaliacao.CursoId}");
    }

    public async Task<bool> ExcluirAvaliacaoAsync(int id, int professorId)
    {
        var avaliacao = await ObterAvaliacaoPorProfessorAsync(id, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacao.CursoId);

        // Arquivar em vez de bloquear quando ja ha tentativa de aluno registrada: antes isso
        // so lancava excecao e deixava o professor sem nenhuma saida pra "limpar" a avaliacao
        // da listagem. Arquivado ja e o mecanismo existente de "lixeira" (visivel/restauravel).
        var possuiTentativas = await _context.TentativasAvaliacao.AnyAsync(tentativa => tentativa.AvaliacaoId == id);
        if (possuiTentativas)
        {
            avaliacao.Arquivar();
            _context.Avaliacoes.Update(avaliacao);
            await _context.SaveChangesAsync();
            await _progressoAlunoService.RecalcularProgressoDoCursoAsync(avaliacao.CursoId);
            return true;
        }

        _context.Avaliacoes.Remove(avaliacao);
        await _context.SaveChangesAsync();
        await _progressoAlunoService.RecalcularProgressoDoCursoAsync(avaliacao.CursoId);
        return false;
    }

    public async Task<IEnumerable<QuestaoPublicada>> ListarQuestoesAsync(int avaliacaoId, int professorId)
    {
        _ = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);

        return await _context.QuestoesPublicadas
            .AsNoTracking()
            .Where(questao => questao.AvaliacaoId == avaliacaoId)
            .Include(questao => questao.Alternativas)
            .Include(questao => questao.Afirmativas)
            .Include(questao => questao.QuestaoBanco!)
                .ThenInclude(questaoBanco => questaoBanco.Anexos)
            .OrderBy(questao => questao.Ordem)
            .ToListAsync();
    }

    public async Task<IEnumerable<QuestaoAvaliacaoAlunoResponseDto>> ListarQuestoesPorAlunoAsync(int avaliacaoId, int alunoId)
    {
        var (avaliacao, _) = await ObterAvaliacaoPublicadaDoAlunoAsync(avaliacaoId, alunoId);

        return avaliacao.Questoes
            .OrderBy(questao => questao.Ordem)
            .Select(MapQuestaoAluno)
            .ToList();
    }

    public async Task<QuestaoPublicada> AdicionarQuestaoAsync(int avaliacaoId, int professorId, CriarQuestaoAvaliacaoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var avaliacaoDaQuestao = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoDaQuestao.CursoId);
        ValidarDadosQuestao(dto);

        var questaoBanco = new QuestaoBanco
        {
            ProfessorAutorId = professorId,
            TituloInterno = dto.TituloInterno.Trim(),
            Contexto = (dto.Contexto ?? string.Empty).Trim(),
            Enunciado = dto.Enunciado.Trim(),
            TipoQuestao = dto.TipoQuestao,
            Tema = (dto.Tema ?? string.Empty).Trim(),
            Subtema = (dto.Subtema ?? string.Empty).Trim(),
            Dificuldade = dto.Dificuldade,
            ExplicacaoPosResposta = (dto.ExplicacaoPosResposta ?? string.Empty).Trim(),
            ReferenciasBibliograficas = (dto.ReferenciasBibliograficas ?? string.Empty).Trim(),
            Ativa = true,
            CriadoEm = DateTime.UtcNow
        };

        questaoBanco.Alternativas = MontarAlternativasBanco(dto);
        questaoBanco.Afirmativas = MontarAfirmativasBanco(dto);
        await _context.QuestoesBanco.AddAsync(questaoBanco);
        await _context.SaveChangesAsync();

        const int tentativasMaximas = 3;
        QuestaoPublicada? questaoPublicada = null;

        for (var tentativa = 1; tentativa <= tentativasMaximas; tentativa++)
        {
            var proximaOrdem = await _context.QuestoesPublicadas
                .Where(questao => questao.AvaliacaoId == avaliacaoId)
                .Select(questao => (int?)questao.Ordem)
                .MaxAsync() ?? 0;

            questaoPublicada = new QuestaoPublicada
            {
                AvaliacaoId = avaliacaoId,
                QuestaoBancoId = questaoBanco.Id,
                Ordem = proximaOrdem + 1,
                ContextoSnapshot = questaoBanco.Contexto,
                EnunciadoSnapshot = questaoBanco.Enunciado,
                TipoQuestao = questaoBanco.TipoQuestao,
                ExplicacaoSnapshot = questaoBanco.ExplicacaoPosResposta,
                ReferenciasBibliograficasSnapshot = questaoBanco.ReferenciasBibliograficas,
                Pontos = decimal.Round(dto.Pontos, 2, MidpointRounding.AwayFromZero),
                Alternativas = MontarAlternativasPublicadas(questaoBanco.Alternativas),
                Afirmativas = MontarAfirmativasPublicadas(questaoBanco.Afirmativas)
            };

            await _context.QuestoesPublicadas.AddAsync(questaoPublicada);

            try
            {
                await _context.SaveChangesAsync();
                break;
            }
            catch (DbUpdateException) when (tentativa < tentativasMaximas)
            {
                _context.Entry(questaoPublicada).State = EntityState.Detached;
                questaoPublicada = null;
            }
        }

        if (questaoPublicada is null)
        {
            throw new InvalidOperationException("Não foi possível definir a ordem da questão agora. Tente novamente.");
        }

        return await _context.QuestoesPublicadas
            .AsNoTracking()
            .Include(questao => questao.Alternativas)
            .Include(questao => questao.Afirmativas)
            .Include(questao => questao.QuestaoBanco)
            .FirstAsync(questao => questao.Id == questaoPublicada.Id);
    }

    public async Task<IEnumerable<QuestaoPublicada>> AdicionarQuestoesEmLoteAsync(int avaliacaoId, int professorId, CriarQuestoesEmLoteDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        if (dto.Questoes.Count == 0)
        {
            throw new ArgumentException("Informe ao menos uma questão para adicionar.");
        }

        var avaliacaoDoLote = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoDoLote.CursoId);

        // Valida TODAS as questoes antes de persistir qualquer uma - tudo-ou-nada,
        // sem risco de o professor confirmar N questoes na revisao e o backend
        // gravar so parte delas porque uma no meio da lista falhou validacao.
        foreach (var questaoDto in dto.Questoes)
        {
            ValidarDadosQuestao(questaoDto);
        }

        const int tentativasMaximas = 3;
        List<QuestaoPublicada>? questoesPublicadas = null;

        for (var tentativa = 1; tentativa <= tentativasMaximas; tentativa++)
        {
            var proximaOrdem = await _context.QuestoesPublicadas
                .Where(questao => questao.AvaliacaoId == avaliacaoId)
                .Select(questao => (int?)questao.Ordem)
                .MaxAsync() ?? 0;

            questoesPublicadas = new List<QuestaoPublicada>();

            foreach (var questaoDto in dto.Questoes)
            {
                var questaoBanco = new QuestaoBanco
                {
                    ProfessorAutorId = professorId,
                    TituloInterno = questaoDto.TituloInterno.Trim(),
                    Contexto = (questaoDto.Contexto ?? string.Empty).Trim(),
                    Enunciado = questaoDto.Enunciado.Trim(),
                    TipoQuestao = questaoDto.TipoQuestao,
                    Tema = (questaoDto.Tema ?? string.Empty).Trim(),
                    Subtema = (questaoDto.Subtema ?? string.Empty).Trim(),
                    Dificuldade = questaoDto.Dificuldade,
                    ExplicacaoPosResposta = (questaoDto.ExplicacaoPosResposta ?? string.Empty).Trim(),
                    ReferenciasBibliograficas = (questaoDto.ReferenciasBibliograficas ?? string.Empty).Trim(),
                    Ativa = true,
                    CriadoEm = DateTime.UtcNow
                };
                questaoBanco.Alternativas = MontarAlternativasBanco(questaoDto);
                questaoBanco.Afirmativas = MontarAfirmativasBanco(questaoDto);

                proximaOrdem += 1;

                var questaoPublicada = new QuestaoPublicada
                {
                    AvaliacaoId = avaliacaoId,
                    QuestaoBanco = questaoBanco,
                    Ordem = proximaOrdem,
                    ContextoSnapshot = questaoBanco.Contexto,
                    EnunciadoSnapshot = questaoBanco.Enunciado,
                    TipoQuestao = questaoBanco.TipoQuestao,
                    ExplicacaoSnapshot = questaoBanco.ExplicacaoPosResposta,
                    ReferenciasBibliograficasSnapshot = questaoBanco.ReferenciasBibliograficas,
                    Pontos = decimal.Round(questaoDto.Pontos, 2, MidpointRounding.AwayFromZero),
                    Alternativas = MontarAlternativasPublicadas(questaoBanco.Alternativas),
                    Afirmativas = MontarAfirmativasPublicadas(questaoBanco.Afirmativas)
                };

                await _context.QuestoesBanco.AddAsync(questaoBanco);
                await _context.QuestoesPublicadas.AddAsync(questaoPublicada);
                questoesPublicadas.Add(questaoPublicada);
            }

            try
            {
                await _context.SaveChangesAsync();
                break;
            }
            catch (DbUpdateException) when (tentativa < tentativasMaximas)
            {
                foreach (var questaoPublicada in questoesPublicadas)
                {
                    _context.Entry(questaoPublicada).State = EntityState.Detached;
                    if (questaoPublicada.QuestaoBanco is not null)
                    {
                        _context.Entry(questaoPublicada.QuestaoBanco).State = EntityState.Detached;
                    }
                }
                questoesPublicadas = null;
            }
        }

        if (questoesPublicadas is null)
        {
            throw new InvalidOperationException("Não foi possível definir a ordem das questões agora. Tente novamente.");
        }

        var idsGerados = questoesPublicadas.Select(questao => questao.Id).ToList();
        return await _context.QuestoesPublicadas
            .AsNoTracking()
            .Include(questao => questao.Alternativas)
            .Include(questao => questao.Afirmativas)
            .Include(questao => questao.QuestaoBanco)
            .Where(questao => idsGerados.Contains(questao.Id))
            .OrderBy(questao => questao.Ordem)
            .ToListAsync();
    }

    public async Task<QuestaoPublicada> AtualizarQuestaoAsync(int avaliacaoId, int questaoId, int professorId, AtualizarQuestaoAvaliacaoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var avaliacaoDaQuestaoAtualizada = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoDaQuestaoAtualizada.CursoId);
        ValidarDadosQuestao(dto);

        // ThenInclude de QuestaoBanco.Alternativas/Afirmativas e obrigatorio aqui: sem
        // carregar essas colecoes, o RemoveRange mais abaixo opera sobre a lista vazia
        // default (List<T> = new() no model) em vez das linhas reais do banco - nao
        // lanca erro nenhum, so nunca apaga as alternativas/afirmativas antigas, que
        // depois colidem com o indice unico (QuestaoBancoId, Letra/Numero) ao inserir
        // as novas com a mesma letra/numero. Bug raiz do erro interno ao editar questao.
        var questaoPublicada = await _context.QuestoesPublicadas
            .Include(questao => questao.Alternativas)
            .Include(questao => questao.Afirmativas)
            .Include(questao => questao.QuestaoBanco!).ThenInclude(banco => banco.Alternativas)
            .Include(questao => questao.QuestaoBanco!).ThenInclude(banco => banco.Afirmativas)
            .FirstOrDefaultAsync(questao => questao.Id == questaoId && questao.AvaliacaoId == avaliacaoId)
            ?? throw new KeyNotFoundException("Questão da avaliação não encontrada.");

        // Mesma guarda ja usada em ExcluirAvaliacaoAsync: depois que um aluno
        // respondeu, a questao nao pode mudar de baixo dos pes de uma correcao ja
        // registrada.
        var possuiTentativas = await _context.TentativasAvaliacao.AnyAsync(tentativa => tentativa.AvaliacaoId == avaliacaoId);
        if (possuiTentativas)
        {
            throw new InvalidOperationException("Esta avaliação já possui tentativas de alunos registradas e as questões não podem mais ser editadas.");
        }

        var questaoBanco = questaoPublicada.QuestaoBanco
            ?? throw new InvalidOperationException("Questão de origem não encontrada.");

        questaoBanco.TituloInterno = dto.TituloInterno.Trim();
        questaoBanco.Contexto = (dto.Contexto ?? string.Empty).Trim();
        questaoBanco.Enunciado = dto.Enunciado.Trim();
        questaoBanco.TipoQuestao = dto.TipoQuestao;
        questaoBanco.Tema = (dto.Tema ?? string.Empty).Trim();
        questaoBanco.Subtema = (dto.Subtema ?? string.Empty).Trim();
        questaoBanco.Dificuldade = dto.Dificuldade;
        questaoBanco.ExplicacaoPosResposta = (dto.ExplicacaoPosResposta ?? string.Empty).Trim();
        questaoBanco.ReferenciasBibliograficas = (dto.ReferenciasBibliograficas ?? string.Empty).Trim();

        // Substitui as listas por completo em vez de casar item a item com o que ja
        // existia - mais simples, e seguro porque a guarda acima garante que ainda
        // nao ha nenhuma resposta de aluno presa a essas alternativas/afirmativas.
        //
        // As exclusoes precisam ser persistidas (SaveChangesAsync) ANTES de inserir
        // as novas linhas: AlternativasQuestoesBanco/Publicadas e AfirmativasQuestoesBanco/
        // Publicadas tem indice unico (QuestaoId, Letra/Numero), e como o professor
        // normalmente mantem as mesmas letras/numeros (A/B/C/D) so trocando texto ou
        // qual e a correta, o INSERT da nova linha colide com a antiga que ainda nao
        // foi fisicamente apagada - EF Core nao garante DELETE antes de INSERT dentro
        // da mesma SaveChangesAsync quando as duas linhas nao tem dependencia de FK
        // entre si. Reproduzido em producao-like (SQL Server real, nao InMemory):
        // SqlException 2601 em IX_AlternativasQuestoesBanco_QuestaoBancoId_Letra.
        // Transacao garante que as duas SaveChangesAsync sao atomicas (tudo ou nada).
        await using var transaction = await _context.Database.BeginTransactionAsync();

        _context.AlternativasQuestoesBanco.RemoveRange(questaoBanco.Alternativas);
        _context.AfirmativasQuestoesBanco.RemoveRange(questaoBanco.Afirmativas);
        _context.AlternativasQuestoesPublicadas.RemoveRange(questaoPublicada.Alternativas);
        _context.AfirmativasQuestoesPublicadas.RemoveRange(questaoPublicada.Afirmativas);
        await _context.SaveChangesAsync();

        questaoBanco.Alternativas = MontarAlternativasBanco(dto);
        questaoBanco.Afirmativas = MontarAfirmativasBanco(dto);

        questaoPublicada.ContextoSnapshot = questaoBanco.Contexto;
        questaoPublicada.EnunciadoSnapshot = questaoBanco.Enunciado;
        questaoPublicada.TipoQuestao = questaoBanco.TipoQuestao;
        questaoPublicada.ExplicacaoSnapshot = questaoBanco.ExplicacaoPosResposta;
        questaoPublicada.ReferenciasBibliograficasSnapshot = questaoBanco.ReferenciasBibliograficas;
        questaoPublicada.Pontos = decimal.Round(dto.Pontos, 2, MidpointRounding.AwayFromZero);
        questaoPublicada.Alternativas = MontarAlternativasPublicadas(questaoBanco.Alternativas);
        questaoPublicada.Afirmativas = MontarAfirmativasPublicadas(questaoBanco.Afirmativas);

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        return await _context.QuestoesPublicadas
            .AsNoTracking()
            .Include(questao => questao.Alternativas)
            .Include(questao => questao.Afirmativas)
            .Include(questao => questao.QuestaoBanco)
            .FirstAsync(questao => questao.Id == questaoPublicada.Id);
    }

    public async Task ReordenarQuestoesAsync(int avaliacaoId, int professorId, ReordenarQuestoesDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var avaliacaoReordenada = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoReordenada.CursoId);

        var questaoIds = dto.Posicoes.Select(posicao => posicao.QuestaoId).ToList();
        if (questaoIds.Count != questaoIds.Distinct().Count())
        {
            throw new ArgumentException("Cada questão só pode aparecer uma vez na nova ordenação.");
        }

        var novasOrdens = dto.Posicoes.Select(posicao => posicao.NovaOrdem).ToList();
        if (novasOrdens.Count != novasOrdens.Distinct().Count())
        {
            throw new ArgumentException("As novas posições não podem se repetir.");
        }

        var questoes = await _context.QuestoesPublicadas
            .Where(questao => questao.AvaliacaoId == avaliacaoId && questaoIds.Contains(questao.Id))
            .ToListAsync();

        if (questoes.Count != questaoIds.Count)
        {
            throw new KeyNotFoundException("Uma ou mais questões informadas não pertencem a esta avaliação.");
        }

        var totalQuestoes = await _context.QuestoesPublicadas.CountAsync(questao => questao.AvaliacaoId == avaliacaoId);
        if (questaoIds.Count != totalQuestoes)
        {
            throw new ArgumentException("Informe a nova posição de todas as questões da avaliação.");
        }

        if (!novasOrdens.OrderBy(ordem => ordem).SequenceEqual(Enumerable.Range(1, totalQuestoes)))
        {
            throw new ArgumentException("As novas posições devem formar uma sequência de 1 a N sem repetições nem lacunas.");
        }

        // Offset temporario antes de aplicar a ordem final - sem isso, trocar duas
        // questoes de posicao colide consigo mesmo no indice unico (AvaliacaoId, Ordem)
        // no meio da operacao.
        var offsetTemporario = totalQuestoes + 1000;
        foreach (var questao in questoes)
        {
            questao.Ordem += offsetTemporario;
        }
        await _context.SaveChangesAsync();

        var posicaoPorQuestaoId = dto.Posicoes.ToDictionary(posicao => posicao.QuestaoId, posicao => posicao.NovaOrdem);
        foreach (var questao in questoes)
        {
            questao.Ordem = posicaoPorQuestaoId[questao.Id];
        }
        await _context.SaveChangesAsync();
    }

    public async Task ExcluirQuestaoAsync(int avaliacaoId, int questaoId, int professorId)
    {
        var avaliacaoDaQuestaoExcluida = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoDaQuestaoExcluida.CursoId);

        // Removia a ultima questao de uma avaliacao publicada sem reclamar -
        // uma das brechas que deixava quiz publicado sem nenhuma questao
        // (achado da auditoria de progresso). Despublicar primeiro.
        if (avaliacaoDaQuestaoExcluida.StatusPublicacao == StatusPublicacao.Publicado
            && avaliacaoDaQuestaoExcluida.Questoes.Count <= 1)
        {
            throw new InvalidOperationException(
                "Esta é a última questão de uma avaliação publicada. Despublique a avaliação antes de removê-la.");
        }

        var questao = await _context.QuestoesPublicadas
            .Include(item => item.Alternativas)
            .FirstOrDefaultAsync(item => item.Id == questaoId && item.AvaliacaoId == avaliacaoId)
            ?? throw new KeyNotFoundException("Questão da avaliação não encontrada.");

        _context.QuestoesPublicadas.Remove(questao);
        await _context.SaveChangesAsync();
    }

    public async Task<TentativaAvaliacaoAlunoResponseDto> EnviarRespostasAlunoAsync(int avaliacaoId, int alunoId, EnviarAvaliacaoAlunoDto dto)
    {
        ArgumentNullException.ThrowIfNull(dto);

        var (avaliacao, matricula) = await ObterAvaliacaoParaEnvioDoAlunoAsync(avaliacaoId, alunoId, dto.IniciadaEm);
        ValidarPeriodoAvaliacao(avaliacao);

        var questoes = avaliacao.Questoes.OrderBy(questao => questao.Ordem).ToList();
        if (questoes.Count == 0)
        {
            throw new InvalidOperationException("A avaliação ainda não possui questões publicadas.");
        }

        var respostasDto = dto.Respostas ?? new List<RespostaAvaliacaoAlunoDto>();
        if (respostasDto.Count == 0)
        {
            throw new ArgumentException("Envie as respostas da avaliação.");
        }

        var questaoIds = questoes.Select(questao => questao.Id).ToHashSet();
        var respostasDuplicadas = respostasDto
            .GroupBy(resposta => resposta.QuestaoId)
            .Any(grupo => grupo.Count() > 1);
        if (respostasDuplicadas || respostasDto.Count != questoes.Count)
        {
            throw new ArgumentException("Responda exatamente uma vez cada questão publicada.");
        }

        // Com a mesma quantidade de respostas e questoes (checado acima), so
        // sobra um jeito de uma resposta apontar pra uma questao que nao
        // esta mais no conjunto atual: o professor trocou/removeu e adicionou
        // outra questao depois que o aluno abriu a avaliacao - o cliente
        // nunca monta uma resposta com um QuestaoId que nao recebeu.
        if (respostasDto.Any(resposta => !questaoIds.Contains(resposta.QuestaoId)))
        {
            throw new ErroEnvioAvaliacaoException(
                HttpStatusCode.Conflict,
                "AVALIACAO_ALTERADA",
                "O professor alterou as questões desta avaliação enquanto você respondia.");
        }

        var tentativasRealizadas = await _context.TentativasAvaliacao
            .CountAsync(tentativa => tentativa.AvaliacaoId == avaliacaoId && tentativa.MatriculaId == matricula.Id);
        // Tentativas extras compradas (30/11) somam no limite deste aluno.
        var tentativasExtras = await _context.TentativasExtrasCompradas
            .CountAsync(extra => extra.AvaliacaoId == avaliacaoId && extra.MatriculaId == matricula.Id);
        if (tentativasRealizadas >= avaliacao.TentativasPermitidas + tentativasExtras)
        {
            throw new InvalidOperationException("O limite de tentativas para esta avaliação já foi atingido.");
        }

        var respostasPorQuestao = respostasDto.ToDictionary(resposta => resposta.QuestaoId);
        var tentativa = new TentativaAvaliacao
        {
            AvaliacaoId = avaliacao.Id,
            MatriculaId = matricula.Id
        };
        var agora = DateTime.UtcNow;
        tentativa.Iniciar(tentativasRealizadas + 1, agora);

        var pontosObtidos = 0m;
        var pontosTotais = 0m;
        var possuiDissertativa = false;

        foreach (var questao in questoes)
        {
            var respostaDto = respostasPorQuestao[questao.Id];
            var resposta = new RespostaAluno
            {
                QuestaoPublicadaId = questao.Id,
                RespostaTexto = string.Empty
            };
            pontosTotais += questao.Pontos;

            if (questao.TipoQuestao == TipoQuestao.Dissertativa)
            {
                var texto = (respostaDto.RespostaTexto ?? string.Empty).Trim();
                if (string.IsNullOrWhiteSpace(texto))
                {
                    throw new ArgumentException("Preencha a resposta dissertativa antes de enviar.");
                }

                possuiDissertativa = true;
                resposta.RespostaTexto = texto;
                resposta.Corrigir(null, 0);
            }
            else
            {
                if (!respostaDto.AlternativaId.HasValue)
                {
                    throw new ArgumentException("Selecione uma alternativa para cada questão objetiva.");
                }

                var alternativa = questao.Alternativas.FirstOrDefault(item => item.Id == respostaDto.AlternativaId.Value)
                    ?? throw new ArgumentException("Alternativa selecionada não pertence a questão informada.");
                var correta = alternativa.EhCorreta;
                var pontos = correta ? questao.Pontos : 0m;

                resposta.AlternativaQuestaoPublicadaId = alternativa.Id;
                resposta.RespostaTexto = alternativa.Texto;
                resposta.Corrigir(correta, pontos);
                pontosObtidos += pontos;
            }

            resposta.RegistrarEnvio(agora);
            tentativa.Respostas.Add(resposta);
        }

        tentativa.MarcarEnvio(agora);
        if (!possuiDissertativa)
        {
            // Nota de 0 a 10 pela proporcao de acertos (decisao F0): os pontos
            // das questoes so dizem quanto cada uma vale perto das outras.
            tentativa.MarcarCorrecao(Avaliacao.CalcularNotaNaEscala(pontosObtidos, pontosTotais), agora);
        }

        await _context.TentativasAvaliacao.AddAsync(tentativa);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            throw new InvalidOperationException("O limite de tentativas para esta avaliação já foi atingido.");
        }

        if (avaliacao.TipoAvaliacao == TipoAvaliacao.Quiz)
        {
            // Quiz e formativo - a conclusao (envio) conta pro progresso do
            // modulo/curso independente de dissertativa, ja que nao gera nota
            // e por isso nao precisa esperar correcao manual.
            await _progressoAlunoService.RecalcularProgressoQuizAsync(matricula.Id, avaliacao.Id);
        }
        else if (!possuiDissertativa)
        {
            await _progressoAlunoService.RecalcularNotaAvaliacaoAsync(matricula.Id, avaliacao.Id);

            await _notificacaoService.NotificarAsync(
                alunoId,
                "Avaliação corrigida",
                $"Sua avaliação \"{avaliacao.Titulo}\" foi corrigida. Nota: {tentativa.NotaBruta:0.##}.",
                TipoNotificacao.AvaliacaoCorrigida,
                "/app/avaliacoes");
        }

        return MapTentativaAluno(tentativa, avaliacao);
    }

    public async Task<RevisaoTentativaResponseDto> ObterRevisaoTentativaAsync(int tentativaId, int alunoId)
    {
        await ValidarAlunoAsync(alunoId);

        var tentativa = await _context.TentativasAvaliacao
            .AsNoTracking()
            .Include(item => item.Avaliacao)
            .Include(item => item.Matricula)
            .Include(item => item.Respostas)
                .ThenInclude(resposta => resposta.QuestaoPublicada!)
                    .ThenInclude(questao => questao.Alternativas)
            .Include(item => item.Respostas)
                .ThenInclude(resposta => resposta.QuestaoPublicada!)
                    .ThenInclude(questao => questao.Afirmativas)
            .Include(item => item.Respostas)
                .ThenInclude(resposta => resposta.QuestaoPublicada!)
                    .ThenInclude(questao => questao.QuestaoBanco!)
                        .ThenInclude(banco => banco!.Anexos)
            .FirstOrDefaultAsync(item => item.Id == tentativaId)
            ?? throw new KeyNotFoundException("Tentativa não encontrada.");

        if (tentativa.Matricula is null || tentativa.Matricula.AlunoId != alunoId)
        {
            throw new InvalidOperationException("Esta tentativa não pertence ao aluno autenticado.");
        }

        if (tentativa.StatusTentativa != StatusTentativaAvaliacao.Corrigida)
        {
            throw new InvalidOperationException("Esta tentativa ainda não foi corrigida.");
        }

        var avaliacao = tentativa.Avaliacao
            ?? throw new InvalidOperationException("Avaliação da tentativa não encontrada.");

        var questoes = tentativa.Respostas
            .OrderBy(resposta => resposta.QuestaoPublicada!.Ordem)
            .Select(resposta =>
            {
                var questao = resposta.QuestaoPublicada!;
                return new RevisaoQuestaoResponseDto
                {
                    QuestaoId = questao.Id,
                    Ordem = questao.Ordem,
                    Contexto = questao.ContextoSnapshot,
                    Enunciado = questao.EnunciadoSnapshot,
                    TipoQuestao = questao.TipoQuestao,
                    Pontos = questao.Pontos,
                    PontosObtidos = resposta.PontosObtidos,
                    Correta = resposta.Correta,
                    AlternativaEscolhidaId = resposta.AlternativaQuestaoPublicadaId,
                    RespostaTexto = questao.TipoQuestao == TipoQuestao.Dissertativa ? resposta.RespostaTexto : string.Empty,
                    Explicacao = questao.ExplicacaoSnapshot,
                    ReferenciasBibliograficas = questao.ReferenciasBibliograficasSnapshot,
                    Alternativas = questao.Alternativas
                        .OrderBy(alternativa => alternativa.Ordem)
                        .Select(alternativa => new RevisaoAlternativaResponseDto
                        {
                            Id = alternativa.Id,
                            Letra = alternativa.Letra,
                            Texto = alternativa.Texto,
                            EhCorreta = alternativa.EhCorreta,
                            Justificativa = alternativa.JustificativaSnapshot
                        })
                        .ToList(),
                    Afirmativas = questao.Afirmativas
                        .OrderBy(afirmativa => afirmativa.Ordem)
                        .Select(afirmativa => new RevisaoAfirmativaResponseDto
                        {
                            Numero = afirmativa.Numero,
                            Texto = afirmativa.Texto,
                            EhCorreta = afirmativa.EhCorreta,
                            Justificativa = afirmativa.JustificativaSnapshot
                        })
                        .ToList(),
                    Anexos = (questao.QuestaoBanco?.Anexos ?? new List<AnexoQuestaoBanco>())
                        .OrderBy(anexo => anexo.Ordem)
                        .Select(anexo => new AnexoQuestaoBancoResponseDto
                        {
                            Id = anexo.Id,
                            Titulo = anexo.Titulo,
                            TipoAnexo = anexo.TipoAnexo,
                            ArquivoUrl = anexo.ArquivoUrl,
                            Ordem = anexo.Ordem
                        })
                        .ToList()
                };
            })
            .ToList();

        return new RevisaoTentativaResponseDto
        {
            TentativaId = tentativa.Id,
            AvaliacaoId = tentativa.AvaliacaoId,
            StatusTentativa = tentativa.StatusTentativa,
            NotaBruta = tentativa.NotaBruta,
            NotaMaxima = avaliacao.NotaMaxima,
            Questoes = questoes
        };
    }

    private async Task<Avaliacao?> ObterDetalheAsync(int id)
    {
        return await _context.Avaliacoes
            .Include(avaliacao => avaliacao.Turma)
            .Include(avaliacao => avaliacao.Modulo)
                .ThenInclude(modulo => modulo!.Curso)
            .Include(avaliacao => avaliacao.ConteudoDidatico)
            .Include(avaliacao => avaliacao.Questoes)
            .FirstOrDefaultAsync(avaliacao => avaliacao.Id == id);
    }

    private async Task<(Avaliacao Avaliacao, Matricula Matricula)> ObterAvaliacaoPublicadaDoAlunoAsync(int avaliacaoId, int alunoId)
    {
        await ValidarAlunoAsync(alunoId);

        var avaliacao = await _context.Avaliacoes
            .AsNoTracking()
            .Where(item => item.Id == avaliacaoId && item.StatusPublicacao == StatusPublicacao.Publicado)
            .Include(item => item.Turma)
            .Include(item => item.Modulo)
                .ThenInclude(modulo => modulo!.Curso)
            .Include(item => item.ConteudoDidatico)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.Alternativas)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.Afirmativas)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.QuestaoBanco)
                    .ThenInclude(banco => banco!.Anexos)
            .FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Avaliação publicada não encontrada.");

        var matricula = await _context.Matriculas
            .AsNoTracking()
            .Include(item => item.Curso)
            .FirstOrDefaultAsync(item =>
                item.AlunoId == alunoId &&
                item.Status == StatusMatricula.Aprovada &&
                item.CursoId == avaliacao.CursoId)
            ?? throw new InvalidOperationException("Esta avaliação não está liberada para a inscrição do aluno.");

        if (!await _acessoAcademicoService.TemAcessoLiberadoAsync(matricula))
        {
            throw new InvalidOperationException("O pagamento deste curso ainda não foi confirmado.");
        }

        if (!await AvaliacaoLiberadaPorProgressoAsync(avaliacao, matricula.Id))
        {
            throw new InvalidOperationException(
                avaliacao.ModuloId.HasValue
                    ? "Conclua todos os conteúdos deste módulo para liberar esta avaliação."
                    : "Conclua todos os conteúdos e quizzes do curso para liberar a avaliação final.");
        }

        return (avaliacao, matricula);
    }

    /// <summary>
    /// Busca a avaliacao pra aceitar o ENVIO do aluno, tolerando que ela
    /// tenha saido do ar (arquivada/despublicada) depois que o aluno abriu -
    /// ao contrario de ObterAvaliacaoPublicadaDoAlunoAsync (usado so pra
    /// ABRIR a avaliacao, que continua exigindo Publicado sempre - um aluno
    /// nao pode comecar a responder algo ja arquivado). Ver docs/historico/bugs/
    /// PROMPT-agente-envio-avaliacao-alterada-durante-resposta.md.
    /// </summary>
    private async Task<(Avaliacao Avaliacao, Matricula Matricula)> ObterAvaliacaoParaEnvioDoAlunoAsync(int avaliacaoId, int alunoId, DateTime? iniciadaEm)
    {
        await ValidarAlunoAsync(alunoId);

        var avaliacao = await _context.Avaliacoes
            .AsNoTracking()
            .Where(item => item.Id == avaliacaoId)
            .Include(item => item.Turma)
            .Include(item => item.Modulo)
                .ThenInclude(modulo => modulo!.Curso)
            .Include(item => item.ConteudoDidatico)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.Alternativas)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.Afirmativas)
            .Include(item => item.Questoes)
                .ThenInclude(questao => questao.QuestaoBanco)
                    .ThenInclude(banco => banco!.Anexos)
            .FirstOrDefaultAsync()
            ?? throw new ErroEnvioAvaliacaoException(
                HttpStatusCode.NotFound,
                "AVALIACAO_REMOVIDA",
                "O professor removeu esta avaliação enquanto você respondia.");

        ValidarIniciadaEm(iniciadaEm, avaliacao);

        if (avaliacao.StatusPublicacao != StatusPublicacao.Publicado)
        {
            ValidarJanelaDeGraca(avaliacao, iniciadaEm);
        }

        var matricula = await _context.Matriculas
            .AsNoTracking()
            .Include(item => item.Curso)
            .FirstOrDefaultAsync(item =>
                item.AlunoId == alunoId &&
                item.Status == StatusMatricula.Aprovada &&
                item.CursoId == avaliacao.CursoId)
            ?? throw new InvalidOperationException("Esta avaliação não está liberada para a inscrição do aluno.");

        if (!await _acessoAcademicoService.TemAcessoLiberadoAsync(matricula))
        {
            throw new InvalidOperationException("O pagamento deste curso ainda não foi confirmado.");
        }

        if (!await AvaliacaoLiberadaPorProgressoAsync(avaliacao, matricula.Id))
        {
            throw new InvalidOperationException(
                avaliacao.ModuloId.HasValue
                    ? "Conclua todos os conteúdos deste módulo para liberar esta avaliação."
                    : "Conclua todos os conteúdos e quizzes do curso para liberar a avaliação final.");
        }

        return (avaliacao, matricula);
    }

    /// <summary>
    /// IniciadaEm vem do cliente, sem forma de autenticar - por isso so serve
    /// pra abrir uma janela de tolerancia curta (ValidarJanelaDeGraca), nunca
    /// pra liberar acesso por si so. Rejeita datas implausiveis: no futuro
    /// (com uma folga pro relogio do cliente) ou anteriores a 1a publicacao
    /// da avaliacao.
    /// </summary>
    private static void ValidarIniciadaEm(DateTime? iniciadaEm, Avaliacao avaliacao)
    {
        if (!iniciadaEm.HasValue)
        {
            return;
        }

        if (iniciadaEm.Value > DateTime.UtcNow.AddMinutes(5))
        {
            throw new ArgumentException("Data de início da avaliação inválida.");
        }

        if (avaliacao.PublicadoEm.HasValue && iniciadaEm.Value < avaliacao.PublicadoEm.Value)
        {
            throw new ArgumentException("Data de início da avaliação inválida.");
        }
    }

    /// <summary>
    /// Avaliacao arquivada ou despublicada (Rascunho) so aceita o envio se:
    /// ja esteve publicada (PublicadoEm - nao zera mais ao despublicar, ver
    /// Avaliacao.VoltarParaRascunho), o aluno abriu antes da mudanca
    /// (IniciadaEm anterior ao AtualizadoEm) e a mudanca foi ha pouco tempo
    /// (TempoLimiteMinutos + 30min de folga, ou 3h quando nao ha limite de
    /// tempo).
    /// </summary>
    private static void ValidarJanelaDeGraca(Avaliacao avaliacao, DateTime? iniciadaEm)
    {
        var foraDaJanela =
            !avaliacao.PublicadoEm.HasValue ||
            !iniciadaEm.HasValue ||
            !avaliacao.AtualizadoEm.HasValue ||
            iniciadaEm.Value >= avaliacao.AtualizadoEm.Value;

        if (!foraDaJanela)
        {
            var janelaDeGraca = avaliacao.TempoLimiteMinutos.HasValue
                ? TimeSpan.FromMinutes(avaliacao.TempoLimiteMinutos.Value + 30)
                : TimeSpan.FromHours(3);

            foraDaJanela = DateTime.UtcNow > avaliacao.AtualizadoEm!.Value + janelaDeGraca;
        }

        if (foraDaJanela)
        {
            throw new ErroEnvioAvaliacaoException(
                HttpStatusCode.Conflict,
                "AVALIACAO_INDISPONIVEL",
                "Esta avaliação foi retirada do ar pelo professor e não aceita mais envios.");
        }
    }

    /// <summary>
    /// Quiz vinculado a um conteudo (ConteudoDidaticoId) libera quando esse
    /// conteudo e concluido; quiz solto do modulo exige 100% dos conteudos
    /// DAQUELE modulo; avaliacao sem modulo (prova/exercicio final) exige 100%
    /// dos conteudos do curso inteiro mais todos os quizzes de modulo ja
    /// enviados. Ver LiberacaoAvaliacoesInfo.
    /// </summary>
    private async Task<bool> AvaliacaoLiberadaPorProgressoAsync(Avaliacao avaliacao, int matriculaId)
    {
        var liberacao = await _progressoAlunoService.ObterLiberacaoAvaliacoesAsync(matriculaId);
        return AvaliacaoLiberadaPorProgresso(avaliacao, liberacao);
    }

    private static bool AvaliacaoLiberadaPorProgresso(Avaliacao avaliacao, LiberacaoAvaliacoesInfo liberacao)
    {
        var quizVinculadoAConteudoDaTrilha =
            avaliacao.TipoAvaliacao == TipoAvaliacao.Quiz &&
            avaliacao.ConteudoDidaticoId.HasValue &&
            liberacao.ConteudosPublicados.Contains(avaliacao.ConteudoDidaticoId.Value);

        if (quizVinculadoAConteudoDaTrilha)
        {
            return liberacao.ConteudosConcluidos.Contains(avaliacao.ConteudoDidaticoId!.Value);
        }

        if (avaliacao.TipoAvaliacao == TipoAvaliacao.Quiz && avaliacao.ModuloId.HasValue)
        {
            return liberacao.ModulosComConteudoCompleto.Contains(avaliacao.ModuloId.Value);
        }

        if (avaliacao.TipoAvaliacao != TipoAvaliacao.Quiz && !avaliacao.ModuloId.HasValue)
        {
            return liberacao.CursoCompleto;
        }

        return true;
    }

    private async Task ValidarProfessorAsync(int professorId)
    {
        var existe = await _context.Professores.AsNoTracking().AnyAsync(professor => professor.Id == professorId);
        if (!existe)
        {
            throw new KeyNotFoundException("Professor não encontrado.");
        }
    }

    private async Task ValidarAlunoAsync(int alunoId)
    {
        var existe = await _context.Alunos.AsNoTracking().AnyAsync(aluno => aluno.Id == alunoId);
        if (!existe)
        {
            throw new KeyNotFoundException("Aluno não encontrado.");
        }
    }

    /// <summary>
    /// CursoId vem direto do DTO (o professor sempre sabe em qual curso esta
    /// trabalhando) — Quiz tem modulo obrigatorio, entao o curso do modulo tem
    /// que bater com o informado; Prova/Exercicio podem nao ter modulo, e nesse
    /// caso o CursoId do DTO e a unica fonte.
    /// </summary>
    private async Task<int> ValidarCursoDaAvaliacaoAsync(int professorId, int cursoId, Modulo? modulo)
    {
        if (modulo is not null && modulo.CursoId != cursoId)
        {
            throw new InvalidOperationException("O módulo selecionado não pertence ao curso informado.");
        }

        if (!await _cursoService.ProfessorPertenceAoCursoAsync(professorId, cursoId))
        {
            throw new InvalidOperationException("O curso informado não está vinculado ao professor autenticado.");
        }

        return cursoId;
    }

    public async Task<ResultadoGeracaoIA> GerarQuestoesComIaAsync(int avaliacaoId, int professorId, IFormFile arquivo, GerarQuestoesIaRequestDto configuracao, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(configuracao);

        var avaliacaoParaIa = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacaoParaIa.CursoId);

        if (arquivo is null || arquivo.Length == 0)
        {
            throw new ArgumentException("Envie um arquivo PDF ou DOCX com o material didatico.");
        }

        var extensao = Path.GetExtension(arquivo.FileName).ToLowerInvariant();
        if (extensao != ".pdf" && extensao != ".docx")
        {
            throw new ArgumentException("Apenas arquivos PDF ou DOCX são aceitos para geração por IA.");
        }

        ResultadoExtracaoMaterial resultadoExtracao;
        await using (var streamLeitura = arquivo.OpenReadStream())
        {
            resultadoExtracao = await _extratorTextoService.ExtrairTextoAsync(streamLeitura, extensao, cancellationToken);
        }

        var ehPdfEscaneado = resultadoExtracao.MotivoFalha == MotivoFalhaExtracao.PdfEscaneado;

        if (!resultadoExtracao.TemTextoExtraivel && !ehPdfEscaneado)
        {
            var motivo = resultadoExtracao.Avisos.FirstOrDefault()
                ?? "O material enviado nao tem texto suficiente para gerar questoes.";
            throw new ArgumentException(motivo);
        }

        // Guardado indefinidamente, mesmo padrao dos demais uploads do sistema
        // (decisao 6 da proposta aprovada) - IFormFile.OpenReadStream() devolve um
        // stream novo a cada chamada, reaberto do inicio, entao reusar "arquivo" aqui
        // depois da extracao acima e seguro.
        await _armazenamentoService.SalvarArquivoAsync(arquivo, "avaliacoes-ia-fontes", new[] { ".pdf", ".docx" }, 20_000_000);

        MaterialParaIaDto material;
        if (ehPdfEscaneado)
        {
            // PDF escaneado, sem texto extraivel por OCR local - em vez de bloquear,
            // o documento vai direto pro modelo de IA, que le a pagina via visao
            // nativa (suportado tanto pela Anthropic quanto pelo Gemini).
            await using var streamBytes = arquivo.OpenReadStream();
            using var buffer = new MemoryStream();
            await streamBytes.CopyToAsync(buffer, cancellationToken);
            material = MaterialParaIaDto.DeDocumento(buffer.ToArray(), "application/pdf");
        }
        else
        {
            material = MaterialParaIaDto.DeTexto(string.Join("\n\n", resultadoExtracao.TextoPorPagina));
        }

        var resultado = await _avaliacaoIAService.GerarQuestoesAsync(material, configuracao, cancellationToken);

        if (ehPdfEscaneado)
        {
            const string avisoVisao = "Este PDF escaneado foi lido diretamente pela IA (sem OCR tradicional) - revise as questoes geradas com atencao, a leitura de texto em imagem pode conter erros.";
            resultado = resultado with { Avisos = resultado.Avisos.Append(avisoVisao).ToList() };
        }

        return resultado;
    }

    public async Task<ResultadoGeracaoIA> GerarQuestoesComIaDeConteudoAsync(
        int avaliacaoId, int professorId, int conteudoDidaticoId, GerarQuestoesIaRequestDto configuracao, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(configuracao);

        var avaliacao = await ObterAvaliacaoPorProfessorAsync(avaliacaoId, professorId);
        await _cursoService.GarantirCursoAbertoParaEdicaoAsync(avaliacao.CursoId);

        var conteudo = await _context.ConteudosDidaticos
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == conteudoDidaticoId, cancellationToken)
            ?? throw new KeyNotFoundException("Conteúdo não encontrado.");

        if (conteudo.CursoId != avaliacao.CursoId)
        {
            throw new InvalidOperationException("O conteúdo informado não pertence ao mesmo curso da avaliação.");
        }

        MaterialParaIaDto material;
        var avisosExtras = new List<string>();

        if (conteudo.TipoConteudo == TipoConteudoDidatico.Texto)
        {
            if (string.IsNullOrWhiteSpace(conteudo.CorpoTexto))
            {
                throw new ArgumentException("Este conteúdo não tem texto suficiente para gerar questões.");
            }

            material = MaterialParaIaDto.DeTexto(conteudo.CorpoTexto);
        }
        else if (conteudo.TipoConteudo == TipoConteudoDidatico.Pdf)
        {
            if (string.IsNullOrWhiteSpace(conteudo.ArquivoUrl))
            {
                throw new ArgumentException("Este conteúdo não tem arquivo associado.");
            }

            var (subpasta, nomeArquivo) = ExtrairSubpastaENomeArquivo(conteudo.ArquivoUrl);

            var primeiraAbertura = await _armazenamentoService.AbrirArquivoAsync(subpasta, nomeArquivo)
                ?? throw new KeyNotFoundException("Arquivo do conteúdo não encontrado no armazenamento.");

            ResultadoExtracaoMaterial resultadoExtracao;
            await using (primeiraAbertura.Conteudo)
            {
                resultadoExtracao = await _extratorTextoService.ExtrairTextoAsync(primeiraAbertura.Conteudo, ".pdf", cancellationToken);
            }

            var ehPdfEscaneado = resultadoExtracao.MotivoFalha == MotivoFalhaExtracao.PdfEscaneado;

            if (!resultadoExtracao.TemTextoExtraivel && !ehPdfEscaneado)
            {
                var motivo = resultadoExtracao.Avisos.FirstOrDefault()
                    ?? "O material nao tem texto suficiente para gerar questoes.";
                throw new ArgumentException(motivo);
            }

            if (ehPdfEscaneado)
            {
                // PDF escaneado, sem texto extraivel por OCR local - mesmo fallback
                // de visao nativa usado no fluxo de upload (GerarQuestoesComIaAsync).
                // Precisa reabrir o arquivo: o stream da extracao ja foi consumido.
                var segundaAbertura = await _armazenamentoService.AbrirArquivoAsync(subpasta, nomeArquivo)
                    ?? throw new KeyNotFoundException("Arquivo do conteúdo não encontrado no armazenamento.");
                using var buffer = new MemoryStream();
                await using (segundaAbertura.Conteudo)
                {
                    await segundaAbertura.Conteudo.CopyToAsync(buffer, cancellationToken);
                }
                material = MaterialParaIaDto.DeDocumento(buffer.ToArray(), "application/pdf");
                avisosExtras.Add(
                    "Este PDF escaneado foi lido diretamente pela IA (sem OCR tradicional) - revise as questoes geradas com atencao, a leitura de texto em imagem pode conter erros.");
            }
            else
            {
                material = MaterialParaIaDto.DeTexto(string.Join("\n\n", resultadoExtracao.TextoPorPagina));
            }
        }
        else
        {
            throw new ArgumentException("Este tipo de conteúdo não pode ser usado como fonte para geração de questões por IA.");
        }

        var resultado = await _avaliacaoIAService.GerarQuestoesAsync(material, configuracao, cancellationToken);

        if (avisosExtras.Count > 0)
        {
            resultado = resultado with { Avisos = resultado.Avisos.Concat(avisosExtras).ToList() };
        }

        return resultado;
    }

    private static (string Subpasta, string NomeArquivo) ExtrairSubpastaENomeArquivo(string arquivoUrl)
    {
        var partes = arquivoUrl.TrimStart('/').Split('/', 3);
        if (partes.Length < 3 || partes[0] != "uploads")
        {
            throw new ArgumentException("URL de arquivo inválida.");
        }

        return (partes[1], partes[2]);
    }

    public async Task<AnexoQuestaoBanco> AdicionarAnexoQuestaoAsync(int questaoBancoId, int professorId, IFormFile arquivo, string titulo, TipoConteudoDidatico tipoAnexo)
    {
        await ValidarQuestaoBancoDoProfessorAsync(professorId, questaoBancoId);

        var (extensoesPermitidas, tamanhoMaximoBytes) = tipoAnexo switch
        {
            TipoConteudoDidatico.Imagem => (new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif" }, 5_000_000L),
            TipoConteudoDidatico.Pdf => (new[] { ".pdf" }, 20_000_000L),
            TipoConteudoDidatico.Video => (new[] { ".mp4", ".webm", ".mov" }, 100_000_000L),
            _ => throw new ArgumentException("Tipo de anexo não aceita upload de arquivo.")
        };

        var arquivoUrl = await _armazenamentoService.SalvarArquivoAsync(arquivo, "questoes", extensoesPermitidas, tamanhoMaximoBytes);
        var proximaOrdem = await _context.AnexosQuestoesBanco
            .Where(anexo => anexo.QuestaoBancoId == questaoBancoId)
            .Select(anexo => (int?)anexo.Ordem)
            .MaxAsync() ?? 0;

        var novoAnexo = new AnexoQuestaoBanco
        {
            QuestaoBancoId = questaoBancoId,
            Titulo = titulo.Trim(),
            TipoAnexo = tipoAnexo.ToString(),
            ArquivoUrl = arquivoUrl,
            Ordem = proximaOrdem + 1
        };

        _context.AnexosQuestoesBanco.Add(novoAnexo);
        await _context.SaveChangesAsync();

        return novoAnexo;
    }

    public async Task RemoverAnexoQuestaoAsync(int questaoBancoId, int anexoId, int professorId)
    {
        await ValidarQuestaoBancoDoProfessorAsync(professorId, questaoBancoId);

        var anexo = await _context.AnexosQuestoesBanco
            .FirstOrDefaultAsync(item => item.Id == anexoId && item.QuestaoBancoId == questaoBancoId)
            ?? throw new KeyNotFoundException("Anexo não encontrado.");

        _context.AnexosQuestoesBanco.Remove(anexo);
        await _context.SaveChangesAsync();
    }

    public async Task<int> CorrigirAvaliacoesPublicadasSemQuestaoAsync()
    {
        var avaliacoesVazias = await _context.Avaliacoes
            .Where(avaliacao =>
                avaliacao.StatusPublicacao == StatusPublicacao.Publicado &&
                !avaliacao.Questoes.Any())
            .ToListAsync();

        if (avaliacoesVazias.Count == 0)
        {
            return 0;
        }

        foreach (var avaliacao in avaliacoesVazias)
        {
            avaliacao.VoltarParaRascunho();
        }

        await _context.SaveChangesAsync();
        return avaliacoesVazias.Count;
    }

    private async Task ValidarQuestaoBancoDoProfessorAsync(int professorId, int questaoBancoId)
    {
        var questaoBanco = await _context.QuestoesBanco
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == questaoBancoId)
            ?? throw new KeyNotFoundException("Questão não encontrada.");

        if (questaoBanco.ProfessorAutorId != professorId)
        {
            throw new InvalidOperationException("A questão informada não pertence ao professor autenticado.");
        }
    }

    /// <summary>
    /// Quiz sempre precisa de um modulo (e o que decide em qual ponto da trilha do
    /// aluno ele aparece). Prova/Exercicio agora podem ficar soltos direto no curso
    /// (moduloId null) — o professor os cria sem escolher modulo, e o aluno os ve na
    /// tela geral de Avaliacoes dele, nao dentro da trilha de um modulo especifico.
    /// </summary>
    private async Task<Modulo?> ValidarModuloAsync(int? moduloId, TipoAvaliacao tipoAvaliacao)
    {
        if (!moduloId.HasValue)
        {
            if (tipoAvaliacao == TipoAvaliacao.Quiz)
            {
                throw new ArgumentException("Selecione um módulo para o quiz.");
            }

            return null;
        }

        return await _context.Modulos
            .AsNoTracking()
            .FirstOrDefaultAsync(modulo => modulo.Id == moduloId.Value)
            ?? throw new KeyNotFoundException("Módulo não encontrado.");
    }

    /// <summary>
    /// Vinculo opcional do quiz a um material especifico do modulo. Prova/Exercicio
    /// costumam ficar soltos no curso (sem modulo, sem material); Quiz pode ser preso
    /// a um material, mas o material precisa pertencer ao mesmo modulo da avaliacao —
    /// nao confiamos so no que o frontend manda.
    /// </summary>
    private async Task<ConteudoDidatico?> ValidarMaterialAsync(int? conteudoDidaticoId, Modulo? modulo)
    {
        if (!conteudoDidaticoId.HasValue)
        {
            return null;
        }

        if (modulo is null)
        {
            throw new InvalidOperationException("Só é possível vincular um material a uma avaliação que tenha módulo definido.");
        }

        var material = await _context.ConteudosDidaticos
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.Id == conteudoDidaticoId.Value)
            ?? throw new KeyNotFoundException("Material não encontrado.");

        if (material.ModuloId != modulo.Id)
        {
            throw new InvalidOperationException("O material informado não pertence ao módulo da avaliação.");
        }

        return material;
    }

    private static void AplicarDados(Avaliacao avaliacao, CriarAvaliacaoDto dto)
    {
        AplicarDadosBase(
            avaliacao,
            dto.Titulo,
            dto.Descricao,
            dto.TipoAvaliacao,
            dto.StatusPublicacao,
            dto.DataAbertura,
            dto.DataFechamento,
            dto.TentativasPermitidas,
            dto.TempoLimiteMinutos,
            dto.PesoProgresso);
    }

    private static void AplicarDados(Avaliacao avaliacao, AtualizarAvaliacaoDto dto)
    {
        AplicarDadosBase(
            avaliacao,
            dto.Titulo,
            dto.Descricao,
            dto.TipoAvaliacao,
            dto.StatusPublicacao,
            dto.DataAbertura,
            dto.DataFechamento,
            dto.TentativasPermitidas,
            dto.TempoLimiteMinutos,
            dto.PesoProgresso);
    }

    // NotaMaxima e PesoNota dos DTOs sao ignorados de proposito: toda
    // avaliacao vale de 0 a 10 e a media e simples (ver Avaliacao.EscalaNota).
    private static void AplicarDadosBase(
        Avaliacao avaliacao,
        string titulo,
        string descricao,
        TipoAvaliacao tipoAvaliacao,
        StatusPublicacao statusPublicacao,
        DateTime? dataAbertura,
        DateTime? dataFechamento,
        int tentativasPermitidas,
        int? tempoLimiteMinutos,
        decimal pesoProgresso)
    {
        var tituloNormalizado = (titulo ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(tituloNormalizado))
        {
            throw new ArgumentException("O título da avaliação é obrigatório.");
        }

        if (dataAbertura.HasValue && dataFechamento.HasValue && dataFechamento.Value <= dataAbertura.Value)
        {
            throw new ArgumentException("A data de fechamento deve ser posterior a data de abertura.");
        }

        if (tempoLimiteMinutos.HasValue && tempoLimiteMinutos.Value <= 0)
        {
            throw new ArgumentException("O tempo limite deve ser maior que zero.");
        }

        if (pesoProgresso <= 0)
        {
            throw new ArgumentException("O peso de progresso deve ser maior que zero.");
        }

        // Quiz: de 1 a 10 tentativas, escolhidas pelo professor (decisao E3 da
        // auditoria de 26/11). Prova/Exercicio seguem sem limite maximo.
        if (tipoAvaliacao == TipoAvaliacao.Quiz && tentativasPermitidas > Avaliacao.MaximoTentativasQuiz)
        {
            throw new ArgumentException($"O quiz pode ter de 1 a {Avaliacao.MaximoTentativasQuiz} tentativas.");
        }

        avaliacao.Titulo = tituloNormalizado;
        avaliacao.Descricao = (descricao ?? string.Empty).Trim();
        avaliacao.TipoAvaliacao = tipoAvaliacao;
        avaliacao.DataAbertura = dataAbertura;
        avaliacao.DataFechamento = dataFechamento;
        avaliacao.TempoLimiteMinutos = tempoLimiteMinutos;
        avaliacao.NotaMaxima = Avaliacao.EscalaNota;
        avaliacao.PesoNota = Avaliacao.PesoNotaUnico;
        avaliacao.PesoProgresso = decimal.Round(pesoProgresso, 2, MidpointRounding.AwayFromZero);
        avaliacao.DefinirTentativasPermitidas(tentativasPermitidas);
        AplicarStatus(avaliacao, statusPublicacao);
    }

    private static void AplicarStatus(Avaliacao avaliacao, StatusPublicacao statusPublicacao)
    {
        var agora = DateTime.UtcNow;

        switch (statusPublicacao)
        {
            case StatusPublicacao.Rascunho:
                avaliacao.VoltarParaRascunho(agora);
                break;
            case StatusPublicacao.Publicado:
                avaliacao.Publicar(agora);
                break;
            case StatusPublicacao.Arquivado:
                avaliacao.Arquivar(agora);
                break;
            default:
                throw new ArgumentException("Status de publicação inválido.");
        }
    }

    // internal (nao private) porque IValidadorQuestaoIaService reaproveita essa mesma
    // regra de negocio antes de aceitar qualquer questao gerada por IA.
    internal static void ValidarDadosQuestao(CriarQuestaoAvaliacaoDto dto, bool exigirGabarito = true)
    {
        if (string.IsNullOrWhiteSpace(dto.TituloInterno))
        {
            throw new ArgumentException("Informe um título interno para a questão.");
        }

        if (string.IsNullOrWhiteSpace(dto.Enunciado))
        {
            throw new ArgumentException("Informe o enunciado da questão.");
        }

        if (dto.Pontos <= 0)
        {
            throw new ArgumentException("A pontuação da questão deve ser maior que zero.");
        }

        if (!Enum.IsDefined(dto.TipoQuestao))
        {
            throw new ArgumentException("Tipo de questão inválido.");
        }

        if (dto.TipoQuestao == TipoQuestao.Dissertativa)
        {
            throw new ArgumentException(MensagemSomenteQuestoesObjetivas);
        }

        if (dto.Alternativas.Count < 2)
        {
            throw new ArgumentException("Informe pelo menos duas alternativas.");
        }

        if (exigirGabarito && dto.Alternativas.Count(alternativa => alternativa.EhCorreta) != 1)
        {
            throw new ArgumentException("Marque exatamente uma alternativa correta.");
        }

        if (dto.Alternativas.Any(alternativa => string.IsNullOrWhiteSpace(alternativa.Letra) || string.IsNullOrWhiteSpace(alternativa.Texto)))
        {
            throw new ArgumentException("Todas as alternativas precisam de letra e texto.");
        }

        if (dto.TipoQuestao == TipoQuestao.AfirmativasCombinadas)
        {
            if (dto.Afirmativas.Count < 2)
            {
                throw new ArgumentException("Informe pelo menos duas afirmativas.");
            }

            if (dto.Afirmativas.Any(afirmativa => string.IsNullOrWhiteSpace(afirmativa.Numero) || string.IsNullOrWhiteSpace(afirmativa.Texto)))
            {
                throw new ArgumentException("Todas as afirmativas precisam de número e texto.");
            }
        }
    }

    private static List<AlternativaQuestaoBanco> MontarAlternativasBanco(CriarQuestaoAvaliacaoDto dto)
    {
        if (dto.TipoQuestao == TipoQuestao.Dissertativa)
        {
            return new List<AlternativaQuestaoBanco>();
        }

        return dto.Alternativas
            .Select((alternativa, index) => new AlternativaQuestaoBanco
            {
                Letra = alternativa.Letra.Trim().ToUpperInvariant()[..1],
                Texto = alternativa.Texto.Trim(),
                EhCorreta = alternativa.EhCorreta,
                Justificativa = (alternativa.Justificativa ?? string.Empty).Trim(),
                Ordem = index + 1
            })
            .ToList();
    }

    private static List<AlternativaQuestaoPublicada> MontarAlternativasPublicadas(IEnumerable<AlternativaQuestaoBanco> alternativas)
    {
        return alternativas
            .OrderBy(alternativa => alternativa.Ordem)
            .Select(alternativa => new AlternativaQuestaoPublicada
            {
                Letra = alternativa.Letra,
                Texto = alternativa.Texto,
                EhCorreta = alternativa.EhCorreta,
                JustificativaSnapshot = alternativa.Justificativa,
                Ordem = alternativa.Ordem
            })
            .ToList();
    }

    private static List<AfirmativaQuestaoBanco> MontarAfirmativasBanco(CriarQuestaoAvaliacaoDto dto)
    {
        if (dto.TipoQuestao != TipoQuestao.AfirmativasCombinadas)
        {
            return new List<AfirmativaQuestaoBanco>();
        }

        return dto.Afirmativas
            .Select((afirmativa, index) => new AfirmativaQuestaoBanco
            {
                Numero = afirmativa.Numero.Trim(),
                Texto = afirmativa.Texto.Trim(),
                EhCorreta = afirmativa.EhCorreta,
                Justificativa = (afirmativa.Justificativa ?? string.Empty).Trim(),
                Ordem = index + 1
            })
            .ToList();
    }

    private static List<AfirmativaQuestaoPublicada> MontarAfirmativasPublicadas(IEnumerable<AfirmativaQuestaoBanco> afirmativas)
    {
        return afirmativas
            .OrderBy(afirmativa => afirmativa.Ordem)
            .Select(afirmativa => new AfirmativaQuestaoPublicada
            {
                Numero = afirmativa.Numero,
                Texto = afirmativa.Texto,
                EhCorreta = afirmativa.EhCorreta,
                JustificativaSnapshot = afirmativa.Justificativa,
                Ordem = afirmativa.Ordem
            })
            .ToList();
    }

    private static void ValidarPeriodoAvaliacao(Avaliacao avaliacao)
    {
        var agora = DateTime.UtcNow;
        if (avaliacao.DataAbertura.HasValue && avaliacao.DataAbertura.Value > agora)
        {
            throw new InvalidOperationException("Esta avaliação ainda não está aberta para resposta.");
        }

        if (avaliacao.DataFechamento.HasValue && avaliacao.DataFechamento.Value < agora)
        {
            throw new InvalidOperationException("O período para responder esta avaliação já foi encerrado.");
        }
    }

    private static AvaliacaoAlunoResponseDto MapAvaliacaoAluno(
        Avaliacao avaliacao,
        int matriculaId,
        IReadOnlyList<TentativaAvaliacao> tentativas,
        bool progressoLiberado,
        string tituloCursoFallback,
        int tentativasExtrasCompradas = 0,
        decimal precoTentativaExtra = 0m)
    {
        var ultimaTentativa = tentativas.OrderByDescending(tentativa => tentativa.NumeroTentativa).FirstOrDefault();
        var melhorNota = tentativas
            .Where(tentativa => tentativa.StatusTentativa == StatusTentativaAvaliacao.Corrigida)
            .Select(tentativa => (decimal?)tentativa.NotaBruta)
            .Max();
        var tentativasRealizadas = tentativas.Count;
        var tentativasPermitidas = avaliacao.TentativasPermitidas + tentativasExtrasCompradas;
        var tentativasRestantes = Math.Max(tentativasPermitidas - tentativasRealizadas, 0);
        var temTentativaPendente = tentativas.Any(tentativa =>
            tentativa.StatusTentativa is StatusTentativaAvaliacao.EmAndamento or StatusTentativaAvaliacao.Enviada);
        var reprovada = TentativaExtraService.EstaReprovada(avaliacao.TipoAvaliacao, tentativasRestantes, melhorNota, temTentativaPendente);
        var periodoEncerrado = avaliacao.DataFechamento.HasValue && avaliacao.DataFechamento.Value < DateTime.UtcNow;

        return new AvaliacaoAlunoResponseDto
        {
            Id = avaliacao.Id,
            MatriculaId = matriculaId,
            Titulo = avaliacao.Titulo,
            Descricao = avaliacao.Descricao,
            TurmaId = avaliacao.TurmaId,
            TurmaNome = avaliacao.Turma?.NomeTurma ?? string.Empty,
            CursoId = avaliacao.CursoId,
            // Avaliacao sem Modulo (prova/exercicio final do curso) nao tem
            // Modulo.Curso pra navegar - cai no titulo da matricula do aluno
            // (ja carregado em ListarAvaliacoesPorAlunoAsync, sem query
            // extra). Ver docs/historico/redesign-mobile/PROMPT-agente-avaliacoes-
            // ajustes-1.md, item 1.
            CursoTitulo = avaliacao.Modulo?.Curso?.Titulo ?? tituloCursoFallback ?? string.Empty,
            ModuloId = avaliacao.ModuloId,
            ModuloTitulo = avaliacao.Modulo?.Titulo ?? string.Empty,
            ConteudoDidaticoId = avaliacao.ConteudoDidaticoId,
            ConteudoDidaticoTitulo = avaliacao.ConteudoDidatico?.Titulo ?? string.Empty,
            TipoAvaliacao = avaliacao.TipoAvaliacao,
            StatusPublicacao = avaliacao.StatusPublicacao,
            DataAbertura = avaliacao.DataAbertura,
            DataFechamento = avaliacao.DataFechamento,
            TentativasPermitidas = tentativasPermitidas,
            TentativasRealizadas = tentativasRealizadas,
            TentativasRestantes = tentativasRestantes,
            TempoLimiteMinutos = avaliacao.TempoLimiteMinutos,
            NotaMaxima = avaliacao.NotaMaxima,
            TotalQuestoes = avaliacao.Questoes?.Count ?? 0,
            UltimaNota = ultimaTentativa?.NotaBruta,
            MelhorNota = melhorNota,
            UltimoStatusTentativa = ultimaTentativa?.StatusTentativa,
            UltimaTentativaId = ultimaTentativa?.Id,
            PublicadoEm = avaliacao.PublicadoEm,
            ProgressoLiberado = progressoLiberado,
            TentativasExtrasCompradas = tentativasExtrasCompradas,
            Reprovada = reprovada,
            PodeComprarTentativaExtra = reprovada && !periodoEncerrado && precoTentativaExtra > 0 &&
                tentativasExtrasCompradas < TentativaExtraComprada.MaximoPorAvaliacao,
            PrecoTentativaExtra = precoTentativaExtra
        };
    }

    private static QuestaoAvaliacaoAlunoResponseDto MapQuestaoAluno(QuestaoPublicada questao)
    {
        return new QuestaoAvaliacaoAlunoResponseDto
        {
            Id = questao.Id,
            AvaliacaoId = questao.AvaliacaoId,
            Ordem = questao.Ordem,
            Contexto = questao.ContextoSnapshot,
            Enunciado = questao.EnunciadoSnapshot,
            TipoQuestao = questao.TipoQuestao,
            Pontos = questao.Pontos,
            Alternativas = questao.Alternativas
                .OrderBy(alternativa => alternativa.Ordem)
                .Select(alternativa => new AlternativaQuestaoAlunoResponseDto
                {
                    Id = alternativa.Id,
                    Letra = alternativa.Letra,
                    Texto = alternativa.Texto,
                    Ordem = alternativa.Ordem
                })
                .ToList(),
            Afirmativas = questao.Afirmativas
                .OrderBy(afirmativa => afirmativa.Ordem)
                .Select(afirmativa => new AfirmativaQuestaoAlunoResponseDto
                {
                    Id = afirmativa.Id,
                    Numero = afirmativa.Numero,
                    Texto = afirmativa.Texto,
                    Ordem = afirmativa.Ordem
                })
                .ToList(),
            Anexos = (questao.QuestaoBanco?.Anexos ?? new List<AnexoQuestaoBanco>())
                .OrderBy(anexo => anexo.Ordem)
                .Select(anexo => new AnexoQuestaoBancoResponseDto
                {
                    Id = anexo.Id,
                    Titulo = anexo.Titulo,
                    TipoAnexo = anexo.TipoAnexo,
                    ArquivoUrl = anexo.ArquivoUrl,
                    Ordem = anexo.Ordem
                })
                .ToList()
        };
    }

    private static TentativaAvaliacaoAlunoResponseDto MapTentativaAluno(TentativaAvaliacao tentativa, Avaliacao avaliacao)
    {
        return new TentativaAvaliacaoAlunoResponseDto
        {
            Id = tentativa.Id,
            AvaliacaoId = tentativa.AvaliacaoId,
            MatriculaId = tentativa.MatriculaId,
            NumeroTentativa = tentativa.NumeroTentativa,
            StatusTentativa = tentativa.StatusTentativa,
            NotaBruta = tentativa.NotaBruta,
            NotaMaxima = avaliacao.NotaMaxima,
            IniciadaEm = tentativa.IniciadaEm,
            EnviadaEm = tentativa.EnviadaEm,
            CorrigidaEm = tentativa.CorrigidaEm
        };
    }
}
