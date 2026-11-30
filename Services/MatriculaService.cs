using Microsoft.EntityFrameworkCore;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

public class MatriculaService : IMatriculaService
{
    private readonly PlataformaContext _context;
    private readonly IMatriculaRepository _matriculaRepository;
    private readonly IGenericRepository<Aluno> _alunoRepository;
    private readonly ICursoService _cursoService;
    private readonly ICertificadoService? _certificadoService;

    // certificadoService opcional so pra nao obrigar os testes existentes
    // (que instanciam MatriculaService direto) a passar um fake - ver o
    // mesmo padrao em CertificadoService/ProgressoAlunoService/PagamentoService.
    public MatriculaService(
        IMatriculaRepository matriculaRepository,
        IGenericRepository<Aluno> alunoRepository,
        PlataformaContext context,
        ICursoService cursoService,
        ICertificadoService? certificadoService = null)
    {
        _context = context;
        _matriculaRepository = matriculaRepository;
        _alunoRepository = alunoRepository;
        _cursoService = cursoService;
        _certificadoService = certificadoService;
    }

    /// <summary>
    /// Ponto de entrada unico pra "aluno ganha uma matricula ja aprovada
    /// sem intervencao de coordenador" — usado tanto no cadastro
    /// (<see cref="Services.AlunoService.CadastrarAlunoCompletoAsync"/>)
    /// quanto na solicitacao pelo Catalogo de Cursos (aluno ja logado
    /// pedindo matricula num curso adicional). Aprova direto no curso (sem
    /// turma) e cria o Pagamento pendente se o curso for pago (via
    /// CriarPagamentoPendenteSeNecessarioAsync) — o acesso ao conteudo
    /// continua bloqueado ate a confirmacao do pagamento (ver
    /// AcessoAcademicoService). Sempre transacional: se a aprovacao falhar
    /// (ex.: aluno ja matriculado), a matricula Pendente intermediaria criada
    /// por CriarMatriculaPendenteAsync tambem e desfeita, evitando um
    /// registro orfao no banco. Quando chamado de dentro de uma transacao ja
    /// aberta pelo chamador (cadastro), reaproveita essa transacao em vez de
    /// abrir uma segunda.
    /// </summary>
    public async Task<Matricula> MatricularComAprovacaoAutomaticaAsync(int alunoId, int cursoId)
    {
        var transacaoJaAberta = _context.Database.CurrentTransaction is not null;
        await using var transaction = transacaoJaAberta ? null : await _context.Database.BeginTransactionAsync();

        var matriculaPendente = await CriarMatriculaPendenteAsync(alunoId, cursoId);

        await AprovarMatriculaAutomaticamenteCoreAsync(matriculaPendente.Id);
        await SalvarComProtecaoDeConcorrenciaAsync();

        if (transaction is not null)
        {
            await transaction.CommitAsync();
        }

        return await _matriculaRepository.ObterMatriculaCompletaAsync(matriculaPendente.Id) ?? matriculaPendente;
    }

    /// <summary>
    /// Compra atomica: funde matricular + confirmar pagamento num unico passo,
    /// usada pelos botoes "Comprar"/"Começar grátis"/"Concluir compra" dos
    /// apps (o aluno nao precisa mais de duas chamadas separadas). Matricula
    /// com pagamento pendente so confirma o pagamento (nao duplica matricula).
    /// Matricula ja aprovada sem pendencia (curso gratuito, ou pago e ja pago)
    /// devolve conflito. Curso Gratuito/Acompanhado encerrado recusa via
    /// MatricularComAprovacaoAutomaticaAsync -> GarantirCursoAbertoParaMatriculaAsync.
    /// </summary>
    public async Task<Matricula> ComprarCursoAsync(int alunoId, int cursoId)
    {
        var transacaoJaAberta = _context.Database.CurrentTransaction is not null;
        await using var transaction = transacaoJaAberta ? null : await _context.Database.BeginTransactionAsync();

        var matriculaAprovada = await _context.Matriculas
            .Include(m => m.Pagamentos)
            .FirstOrDefaultAsync(m => m.AlunoId == alunoId && m.CursoId == cursoId && m.Status == StatusMatricula.Aprovada);

        int matriculaId;

        if (matriculaAprovada is not null)
        {
            var pagamentoPendente = matriculaAprovada.Pagamentos.FirstOrDefault(p => p.Status == StatusPagamento.Pendente);

            if (pagamentoPendente is null)
            {
                var precoAtual = await _context.Cursos
                    .Where(curso => curso.Id == cursoId)
                    .Select(curso => curso.Preco)
                    .FirstOrDefaultAsync();

                // So matricula com TODOS os pagamentos Cancelados (desistiu ou
                // venceu, ver PagamentoVencimentoExecutor) compra de novo, pelo
                // preco ATUAL do curso. Sem pagamento nenhum o aluno entrou de
                // graca - inclusive quando o curso era Gratuito/Acompanhado sem
                // preco e depois foi convertido em Pago (teste de 27/11: era
                // cobrado de novo por um curso que ja tinha).
                var soPagamentosCancelados = matriculaAprovada.Pagamentos.Count > 0 &&
                    matriculaAprovada.Pagamentos.All(p => p.Status == StatusPagamento.Cancelado);
                if (!soPagamentosCancelados || precoAtual <= 0)
                {
                    throw new InvalidOperationException("Você já tem este curso.");
                }

                pagamentoPendente = Pagamento.CriarPendente(matriculaAprovada.Id, precoAtual);
                await _context.Pagamentos.AddAsync(pagamentoPendente);
            }

            pagamentoPendente.ConfirmarPagamento();
            await SalvarComProtecaoDeConcorrenciaAsync();
            matriculaId = matriculaAprovada.Id;
        }
        else
        {
            // "So compra o que esta a venda": regra independente do guard de
            // GarantirCursoAbertoParaMatriculaAsync (que nunca bloqueia PagoPacote,
            // ver CursoService) - um pacote fora da venda nao aparece no catalogo,
            // mas ainda podia ser comprado direto pelo id sem esta checagem.
            var cursoDaCompra = await _context.Cursos
                .Where(curso => curso.Id == cursoId)
                .Select(curso => new { curso.ModeloCurso, curso.PublicadoParaVendaEm })
                .FirstOrDefaultAsync();

            if (cursoDaCompra is not null && cursoDaCompra.ModeloCurso == ModeloCurso.PagoPacote && !cursoDaCompra.PublicadoParaVendaEm.HasValue)
            {
                throw new InvalidOperationException("Este curso não está disponível para compra no momento.");
            }

            var matriculaNova = await MatricularComAprovacaoAutomaticaAsync(alunoId, cursoId);
            matriculaId = matriculaNova.Id;

            var pagamentoRecente = await _context.Pagamentos
                .FirstOrDefaultAsync(p => p.MatriculaId == matriculaId && p.Status == StatusPagamento.Pendente);

            if (pagamentoRecente is not null)
            {
                pagamentoRecente.ConfirmarPagamento();
                await SalvarComProtecaoDeConcorrenciaAsync();
            }
        }

        if (_certificadoService is not null)
        {
            await _certificadoService.TentarEmitirAutomaticamenteAsync(matriculaId);
        }

        if (transaction is not null)
        {
            await transaction.CommitAsync();
        }

        return await _matriculaRepository.ObterMatriculaCompletaAsync(matriculaId)
            ?? throw new KeyNotFoundException("Inscrição não encontrada após a compra.");
    }

    /// <summary>
    /// Cria a matricula em estado Pendente, sem turma — passo intermediario
    /// interno usado por <see cref="MatricularComAprovacaoAutomaticaAsync"/>
    /// antes de aprova-la automaticamente. Nao e mais exposto na interface
    /// publica: nenhum fluxo de negocio hoje precisa de uma matricula que
    /// fique Pendente sem ser imediatamente resolvida/aprovada.
    /// </summary>
    private async Task<Matricula> CriarMatriculaPendenteAsync(int alunoId, int cursoId)
    {
        await _cursoService.GarantirCursoAbertoParaMatriculaAsync(cursoId);

        var precoCurso = await _context.Cursos
            .Where(curso => curso.Id == cursoId)
            .Select(curso => curso.Preco)
            .FirstOrDefaultAsync();

        var novaMatricula = new Matricula
        {
            AlunoId = alunoId,
            CursoId = cursoId,
            CodigoRegistro = await GerarCodigoMatriculaAsync()
        };
        // Congela o preco do curso no momento da matricula (ver
        // Matricula.ValorNaMatricula) — fonte de verdade da decisao de
        // acesso, pra nunca depender do Curso.Preco ao vivo.
        novaMatricula.DefinirValorNaMatricula(precoCurso);
        novaMatricula.RegistrarSolicitacao(DateTime.UtcNow);

        await _matriculaRepository.AdicionarAsync(novaMatricula);
        await _matriculaRepository.SalvarAlteracoesAsync();

        return novaMatricula;
    }

    public async Task<Matricula> ObterMatriculaPorIdAsync(int id)
    {
        return await _matriculaRepository.ObterMatriculaCompletaAsync(id)
            ?? throw new KeyNotFoundException("Inscrição não encontrada.");
    }

    public async Task<IEnumerable<Matricula>> ListarMatriculasPorAlunoAsync(int alunoId)
    {
        _ = await _alunoRepository.ObterPorIdAsync(alunoId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");

        return await _matriculaRepository.ObterMatriculasPorAlunoAsync(alunoId);
    }

    public async Task<(IEnumerable<Matricula> Itens, int TotalItens)> ListarMatriculasAsync(int? pagina, int? tamanhoPagina, int? coordenadorId)
    {
        var (itens, totalItens) = await _matriculaRepository.ListarPaginadoAsync(pagina, tamanhoPagina, coordenadorId);
        return (itens, totalItens);
    }

    /// <summary>
    /// Salva as alteracoes traduzindo uma violacao do indice unico
    /// IX_Matriculas_AlunoId_CursoId_Aprovada (duas aprovacoes simultaneas da
    /// mesma pendencia) num erro de negocio claro, em vez do 500 generico que
    /// o middleware daria pra uma DbUpdateException nao mapeada.
    /// </summary>
    private async Task SalvarComProtecaoDeConcorrenciaAsync()
    {
        try
        {
            await _matriculaRepository.SalvarAlteracoesAsync();
        }
        catch (DbUpdateException)
        {
            throw new InvalidOperationException(
                "Esta inscrição já foi aprovada em outra requisição simultânea.");
        }
    }

    public async Task CancelarMatriculaAsync(int matriculaId)
    {
        var matricula = await _matriculaRepository.ObterPorIdAsync(matriculaId)
            ?? throw new KeyNotFoundException("Inscrição não encontrada.");

        if (matricula.Status != StatusMatricula.Pendente)
        {
            throw new InvalidOperationException("Apenas inscrições pendentes podem ser canceladas.");
        }

        matricula.Cancelar();

        _matriculaRepository.Atualizar(matricula);
        await _matriculaRepository.SalvarAlteracoesAsync();
    }

    public async Task ReabrirMatriculaAsync(int matriculaId)
    {
        var matricula = await _matriculaRepository.ObterPorIdAsync(matriculaId)
            ?? throw new KeyNotFoundException("Inscrição não encontrada.");

        if (matricula.Status != StatusMatricula.Rejeitada)
        {
            throw new InvalidOperationException("Apenas inscrições rejeitadas podem ser reabertas.");
        }

        matricula.Reabrir();

        _matriculaRepository.Atualizar(matricula);
        await _matriculaRepository.SalvarAlteracoesAsync();
    }

    private Task<string> GerarCodigoMatriculaAsync() =>
        CodigoRegistroGenerator.GerarCodigoUnicoAsync(
            CodigoRegistroGenerator.GerarMatricula,
            codigo => _context.Matriculas.AnyAsync(matricula => matricula.CodigoRegistro == codigo),
            "a matricula");

    private async Task GarantirCodigoAlunoAsync(Aluno aluno)
    {
        var matriculaAtual = aluno.Matricula?.Trim();

        if (!string.IsNullOrWhiteSpace(matriculaAtual) &&
            !matriculaAtual.Equals("Pendente", StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        aluno.Matricula = await GerarCodigoAlunoAsync(aluno.Id);
    }

    private Task<string> GerarCodigoAlunoAsync(int alunoId) =>
        CodigoRegistroGenerator.GerarCodigoUnicoAsync(
            CodigoRegistroGenerator.GerarAluno,
            codigo => _context.Alunos.AnyAsync(aluno => aluno.Id != alunoId && aluno.Matricula == codigo),
            "o aluno");

    private async Task AprovarMatriculaAutomaticamenteCoreAsync(int matriculaId)
    {
        var matricula = await _context.Matriculas
            .Include(m => m.Aluno)
            .FirstOrDefaultAsync(m => m.Id == matriculaId)
            ?? throw new KeyNotFoundException("Inscrição não encontrada.");

        if (matricula.Status != StatusMatricula.Pendente)
        {
            throw new InvalidOperationException("Apenas inscrições pendentes podem ser aprovadas.");
        }

        var aluno = matricula.Aluno
            ?? await _alunoRepository.ObterPorIdAsync(matricula.AlunoId)
            ?? throw new KeyNotFoundException("Aluno não encontrado.");

        await AprovarNoCursoAsync(matricula, aluno);
    }

    /// <summary>
    /// Aprova uma matricula pendente diretamente no curso (sem turma) —
    /// unico caminho de aprovacao, usado por
    /// <see cref="AprovarMatriculaAutomaticamenteCoreAsync"/> (fluxo
    /// automatico de matricula). Retorna a matricula que ficou como a
    /// aprovada no curso: a própria <paramref name="matricula"/>, ou a
    /// matricula já aprovada anteriormente caso a pendência seja consolidada
    /// nela.
    /// </summary>
    private async Task<Matricula> AprovarNoCursoAsync(Matricula matricula, Aluno aluno)
    {
        var matriculaAtiva = await ObterMatriculaAprovadaNoCursoAsync(matricula);
        if (matriculaAtiva is not null)
        {
            await ConsolidarMatriculaDuplicadaAsync(matricula, matriculaAtiva, aluno);
            return matriculaAtiva;
        }

        await GarantirAlunoSemOutraMatriculaPendenteNoCursoAsync(matricula);

        if (string.IsNullOrWhiteSpace(matricula.CodigoRegistro))
        {
            matricula.CodigoRegistro = await GerarCodigoMatriculaAsync();
        }

        matricula.Aprovar();
        await GarantirCodigoAlunoAsync(aluno);
        await CriarPagamentoPendenteSeNecessarioAsync(matricula);

        return matricula;
    }

    /// <summary>
    /// Pagamento simulado: se o curso tiver preco, registra uma cobranca
    /// pendente vinculada a matricula recem-aprovada. Nao ha integracao com
    /// gateway externo — o aluno "paga" confirmando via PagamentosController,
    /// e o registro so existe pra o app nao tratar Curso.Preco como decorativo.
    /// Le ValorNaMatricula (ja congelado na propria matricula, ver
    /// CriarMatriculaPendenteAsync), nao o Curso.Preco atual.
    /// </summary>
    private async Task CriarPagamentoPendenteSeNecessarioAsync(Matricula matricula)
    {
        var jaTemPagamento = await _context.Pagamentos
            .AnyAsync(pagamento => pagamento.MatriculaId == matricula.Id);
        if (jaTemPagamento)
        {
            return;
        }

        if (matricula.ValorNaMatricula <= 0)
        {
            return;
        }

        await _context.Pagamentos.AddAsync(Pagamento.CriarPendente(matricula.Id, matricula.ValorNaMatricula));
    }

    private async Task<Matricula?> ObterMatriculaAprovadaNoCursoAsync(Matricula matricula)
    {
        return await _context.Matriculas.FirstOrDefaultAsync(item =>
            item.Id != matricula.Id &&
            item.AlunoId == matricula.AlunoId &&
            item.CursoId == matricula.CursoId &&
            item.Status == StatusMatricula.Aprovada);
    }

    private async Task GarantirAlunoSemOutraMatriculaPendenteNoCursoAsync(Matricula matricula)
    {
        var jaPossuiMatriculaPendente = await _context.Matriculas.AnyAsync(item =>
            item.Id != matricula.Id &&
            item.AlunoId == matricula.AlunoId &&
            item.CursoId == matricula.CursoId &&
            item.Status == StatusMatricula.Pendente);

        if (jaPossuiMatriculaPendente)
        {
            throw new InvalidOperationException("O aluno já possui outra inscrição pendente neste curso.");
        }
    }

    private async Task ConsolidarMatriculaDuplicadaAsync(
        Matricula matriculaDuplicada,
        Matricula matriculaAtiva,
        Aluno aluno)
    {
        if (string.IsNullOrWhiteSpace(matriculaAtiva.CodigoRegistro))
        {
            matriculaAtiva.CodigoRegistro = await GerarCodigoMatriculaAsync();
        }

        matriculaDuplicada.Cancelar();
        await GarantirCodigoAlunoAsync(aluno);
    }
}
