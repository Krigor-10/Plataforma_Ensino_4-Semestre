using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.Models;
using PlataformaEnsino.API.Services;
using Xunit;

namespace PlataformaEnsino.Tests;

// Fake minimo so pra CertificadoService.AprovacaoCertificadoSimuladaHabilitada
// ler EnvironmentName via IsProduction()/IsDevelopment() - os outros membros
// nunca sao acessados por esse caminho, ficam com valor qualquer.
file sealed class AmbienteFalso : IHostEnvironment
{
    public string EnvironmentName { get; set; } = Environments.Development;
    public string ApplicationName { get; set; } = "PlataformaEnsino.Tests";
    public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
    public IFileProvider ContentRootFileProvider { get; set; } = null!;
}

// CertificadoService usa Attach()/Entry() esperando a entidade ainda nao rastreada
// (padrao normal quando cada requisicao HTTP tem seu proprio DbContext). Por isso,
// cada teste aqui usa um nome de banco em memoria compartilhado, mas abre um
// PlataformaContext NOVO pro servico sob teste — igual ao que aconteceria de verdade
// entre a matricula ser criada numa requisicao anterior e o certificado ser emitido
// numa requisicao posterior.
public class CertificadoServiceTests
{
    private static Aluno CriarAluno(PlataformaContext context)
    {
        var aluno = new Aluno
        {
            Nome = "Aluno Teste",
            Email = $"{Guid.NewGuid():N}@teste.local",
            Cpf = "11122233344",
            Telefone = "11999990000",
            Cep = "01001-000",
            Rua = "Rua Teste",
            Numero = "1",
            Bairro = "Centro",
            Cidade = "Sao Paulo",
            Estado = "SP",
            Matricula = "MAT-0001"
        };
        aluno.ConfigurarAcesso("Aluno", "hash-fake");

        context.Alunos.Add(aluno);
        context.SaveChanges();
        return aluno;
    }

    private static Curso CriarCurso(PlataformaContext context)
    {
        var curso = new Curso { Titulo = "Curso Teste", CodigoRegistro = "CUR-0001" };
        context.Cursos.Add(curso);
        context.SaveChanges();
        return curso;
    }

    private static Turma CriarTurma(PlataformaContext context, int cursoId)
    {
        var turma = new Turma { NomeTurma = "Turma Teste", CodigoRegistro = "TUR-0001", CursoId = cursoId };
        context.Turmas.Add(turma);
        context.SaveChanges();
        return turma;
    }

    private static Matricula CriarMatriculaAprovada(
        PlataformaContext context, Aluno aluno, Curso curso, Turma turma, decimal percentualConclusao = 100)
    {
        var matricula = new Matricula
        {
            AlunoId = aluno.Id,
            CursoId = curso.Id,
            CodigoRegistro = $"MAT-{Guid.NewGuid():N}"[..16]
        };
        matricula.DefinirValorNaMatricula(curso.Preco);
        matricula.VincularTurma(turma.Id);
        matricula.AprovarComTurma(turma.Id, curso.Id);
        context.Matriculas.Add(matricula);
        context.SaveChanges();

        context.ProgressosCursosAlunos.Add(new ProgressoCursoAluno
        {
            MatriculaId = matricula.Id,
            CursoId = curso.Id,
            PercentualConclusao = percentualConclusao
        });
        context.SaveChanges();

        return matricula;
    }

    [Fact]
    public async Task EmitirCertificadoAsync_CursoConcluido_EmiteCertificado()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var resultado = await new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico)).EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.NotNull(resultado.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadoAsync_ChamadoDuasVezes_MantemADataDaPrimeiraEmissao()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma);

        using var primeiroContexto = TestContextFactory.Criar(nomeBanco);
        var primeiraEmissao = await new CertificadoService(primeiroContexto, new AcessoAcademicoService(primeiroContexto)).EmitirCertificadoAsync(aluno.Id, matricula.Id);

        using var segundoContexto = TestContextFactory.Criar(nomeBanco);
        var segundaEmissao = await new CertificadoService(segundoContexto, new AcessoAcademicoService(segundoContexto)).EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.Equal(primeiraEmissao.CertificadoEmitidoEm, segundaEmissao.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadoAsync_MatriculaNaoAprovada_LancaArgumentException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var matricula = new Matricula { AlunoId = aluno.Id, CursoId = curso.Id, CodigoRegistro = "MAT-PEND" };
        context.Matriculas.Add(matricula);
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_CursoIncompleto_LancaArgumentException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 50);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_AvaliacaoPublicadaSemCorrecao_LancaArgumentException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_MatriculaSemTurmaComAvaliacaoPendente_LancaArgumentException()
    {
        // Fix do bug critico: matricula aprovada pelo fluxo atual (sem Turma)
        // precisa continuar bloqueando certificado quando ha avaliacao pendente.
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);

        var matricula = new Matricula { AlunoId = aluno.Id, CursoId = curso.Id, CodigoRegistro = $"MAT-{Guid.NewGuid():N}"[..16] };
        matricula.Aprovar();
        context.Matriculas.Add(matricula);
        context.SaveChanges();
        context.ProgressosCursosAlunos.Add(new ProgressoCursoAluno
        {
            MatriculaId = matricula.Id,
            CursoId = curso.Id,
            PercentualConclusao = 100
        });
        context.SaveChanges();

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_AvaliacaoPublicadaJaCorrigida_EmiteCertificado()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        contextoDeArranjo.Avaliacoes.Add(avaliacao);
        contextoDeArranjo.SaveChanges();
        contextoDeArranjo.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        contextoDeArranjo.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(8, 1, OrigemCorrecaoNota.Automatica);
        contextoDeArranjo.LancamentosNotasAlunos.Add(lancamento);
        // Fora do fluxo real, o lancamento nao passa por ProgressoAlunoService.
        // RecalcularMediaCursoAsync, entao a NotaFinal da matricula precisa ser
        // simulada aqui pra bater com o que o pipeline real calcularia (8/10 * 10 = 8).
        matricula.LancarNotaFinal(8m);
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var resultado = await service.EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.NotNull(resultado.CertificadoEmitidoEm);
    }

    [Theory]
    [InlineData(6.99, false)]
    [InlineData(7.00, true)]
    [InlineData(8.50, true)]
    [InlineData(10.00, true)]
    public async Task EmitirCertificadoAsync_NotaFinalVersusMediaMinima_SeguirCriterioDeAprovacao(decimal notaFinal, bool deveEmitir)
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        contextoDeArranjo.Avaliacoes.Add(avaliacao);
        contextoDeArranjo.SaveChanges();
        contextoDeArranjo.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        contextoDeArranjo.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(notaFinal, 1, OrigemCorrecaoNota.Automatica);
        contextoDeArranjo.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(notaFinal);
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));

        if (deveEmitir)
        {
            var resultado = await service.EmitirCertificadoAsync(aluno.Id, matricula.Id);
            Assert.NotNull(resultado.CertificadoEmitidoEm);
        }
        else
        {
            await Assert.ThrowsAsync<ArgumentException>(() => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
        }
    }

    [Fact]
    public async Task EmitirCertificadoAsync_CursoSoComQuizSemAvaliacaoFormal_NaoExigeNotaMinima()
    {
        // Cursos sem Prova/Exercicio publicada nunca calculam NotaFinal (fica 0,
        // default da matricula) - a regra de nota minima nao pode bloquear esse caso.
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var resultado = await service.EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.NotNull(resultado.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task VerificarRequisitosAsync_NotaAbaixoDoMinimo_RetornaPendenciaSemLancarExcecaoNemEmitir()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(6.99m, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(6.99m);
        context.SaveChanges();

        var matriculaRecarregada = context.Matriculas
            .Include(m => m.Curso)
            .Include(m => m.ProgressosCurso)
            .First(m => m.Id == matricula.Id);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var pendencias = await service.VerificarRequisitosAsync(matriculaRecarregada);

        Assert.Contains("A nota final do curso precisa ser igual ou superior a 7,00 para emitir o certificado.", pendencias);
        Assert.Null(matriculaRecarregada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task VerificarRequisitosAsync_TodosRequisitosCumpridos_RetornaListaVazia()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var matriculaRecarregada = context.Matriculas
            .Include(m => m.Curso)
            .Include(m => m.ProgressosCurso)
            .First(m => m.Id == matricula.Id);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var pendencias = await service.VerificarRequisitosAsync(matriculaRecarregada);

        Assert.Empty(pendencias);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_RefleteCertificadoDisponivelPorMatricula()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var cursoOk = CriarCurso(contextoDeArranjo);
        var turmaOk = CriarTurma(contextoDeArranjo, cursoOk.Id);
        var matriculaOk = CriarMatriculaAprovada(contextoDeArranjo, aluno, cursoOk, turmaOk, percentualConclusao: 100);

        var cursoIncompleto = CriarCurso(contextoDeArranjo);
        var turmaIncompleto = CriarTurma(contextoDeArranjo, cursoIncompleto.Id);
        var matriculaIncompleta = CriarMatriculaAprovada(contextoDeArranjo, aluno, cursoIncompleto, turmaIncompleto, percentualConclusao: 40);

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var status = await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id);

        var statusOk = status.Single(item => item.Matricula.Id == matriculaOk.Id);
        var statusIncompleto = status.Single(item => item.Matricula.Id == matriculaIncompleta.Id);

        Assert.True(statusOk.CertificadoDisponivel);
        Assert.Empty(statusOk.Pendencias);
        Assert.False(statusIncompleto.CertificadoDisponivel);
        Assert.Contains("O curso ainda não foi concluído.", statusIncompleto.Pendencias);

        // So verifica, nao emite - nenhuma das duas matriculas deve ter sido alterada.
        Assert.Null(statusOk.Matricula.CertificadoEmitidoEm);
        Assert.Null(statusIncompleto.Matricula.CertificadoEmitidoEm);
    }

    // ---------- Situacao (docs/historico/certificados-mobile/PROMPT-agente-certificados-mobile.md, item 1) ----------

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_SemAcessoLiberado_SituacaoAguardandoPagamento()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.Preco = 500;
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("AguardandoPagamento", status.Situacao);
        Assert.False(status.CertificadoDisponivel);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_ProgressoIncompleto_SituacaoEmAndamento()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 40);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("EmAndamento", status.Situacao);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_AvaliacaoPublicadaNaoRealizada_SituacaoAvaliacaoPendente()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        // Item 3 da auditoria de 28/11: nao fez ainda != aguardando correcao.
        Assert.Equal("AvaliacaoPendente", status.Situacao);
        Assert.Equal("Falta 1 avaliação (prova/exercício) para concluir o curso.", status.Pendencias[0]);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_AvaliacaoEnviadaSemCorrecao_SituacaoAguardandoCorrecao()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        var tentativa = new TentativaAvaliacao { AvaliacaoId = avaliacao.Id, MatriculaId = matricula.Id };
        tentativa.Iniciar(1);
        tentativa.MarcarEnvio();
        context.TentativasAvaliacao.Add(tentativa);
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("AguardandoCorrecao", status.Situacao);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_NotaAbaixoDoMinimo_SituacaoNotaAbaixoDoMinimo()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(6.99m, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(6.99m);
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("NotaAbaixoDoMinimo", status.Situacao);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_AcompanhadoProfessorNaoConcluiu_SituacaoAguardandoConclusaoProfessor()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("AguardandoConclusaoProfessor", status.Situacao);
        Assert.Contains("professor e o coordenador", Assert.Single(status.Pendencias));
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_AcompanhadoConcluidoSemEncerrar_SituacaoAguardandoEncerramento()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("AguardandoEncerramento", status.Situacao);
        Assert.Equal("Este curso ainda não foi encerrado pelo coordenador.", Assert.Single(status.Pendencias));
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_SemPagamentoEProgressoIncompleto_SituacaoAguardandoPagamentoTemPrioridade()
    {
        // Ordem da situacao (item 1 do prompt): AguardandoPagamento vem antes
        // de EmAndamento - com os dois sinais verdadeiros ao mesmo tempo, o
        // primeiro da lista e que vale.
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.Preco = 500;
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 40);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("AguardandoPagamento", status.Situacao);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_TudoCumprido_SituacaoDisponivel()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("Disponivel", status.Situacao);
        Assert.True(status.CertificadoDisponivel);
    }

    [Fact]
    public async Task ListarStatusCertificadosDoAlunoAsync_CertificadoJaEmitidoComAvaliacaoNovaPendente_ContinuaSituacaoEmitido()
    {
        // Bug corrigido (Causa 1 do prompt): um certificado ja emitido nao
        // pode sumir/ficar bloqueado so porque uma avaliacao nova entrou no
        // curso depois, sem correcao ainda.
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);
        matricula.EmitirCertificado();
        contextoDeArranjo.SaveChanges();

        var avaliacao = new Avaliacao { Titulo = "Prova Nova", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        contextoDeArranjo.Avaliacoes.Add(avaliacao);
        contextoDeArranjo.SaveChanges();
        contextoDeArranjo.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));

        Assert.Equal("Emitido", status.Situacao);
        Assert.True(status.CertificadoDisponivel);
        Assert.Empty(status.Pendencias);
    }

    [Fact]
    public async Task EmitirCertificadoAsync_JaEmitidoComAvaliacaoNovaPendente_DevolveCertificadoSemLancarExcecao()
    {
        // Mesmo bug do teste acima, agora pelo caminho do POST (item 2 do
        // prompt): idempotente mesmo quando a avaliacao nova ja existe.
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);
        matricula.EmitirCertificado();
        var dataOriginal = matricula.CertificadoEmitidoEm;
        contextoDeArranjo.SaveChanges();

        var avaliacao = new Avaliacao { Titulo = "Prova Nova", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        contextoDeArranjo.Avaliacoes.Add(avaliacao);
        contextoDeArranjo.SaveChanges();
        contextoDeArranjo.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var resultado = await service.EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.Equal(dataOriginal, resultado.CertificadoEmitidoEm);
    }

    // ---------- TentarEmitirAutomaticamenteAsync (item 0) ----------

    [Fact]
    public async Task TentarEmitirAutomaticamenteAsync_SemPendencia_EmiteENotifica()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var notificacaoService = new NotificacaoService(context, Microsoft.Extensions.Logging.Abstractions.NullLogger<NotificacaoService>.Instance);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), notificacaoService: notificacaoService);

        await service.TentarEmitirAutomaticamenteAsync(matricula.Id);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.NotNull(matriculaAtualizada.CertificadoEmitidoEm);

        var notificacao = Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == aluno.Id));
        Assert.Equal(TipoNotificacao.CertificadoEmitido, notificacao.Tipo);
    }

    [Fact]
    public async Task TentarEmitirAutomaticamenteAsync_ComPendencia_NaoEmiteNemNotifica()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 40);

        var notificacaoService = new NotificacaoService(context, Microsoft.Extensions.Logging.Abstractions.NullLogger<NotificacaoService>.Instance);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), notificacaoService: notificacaoService);

        await service.TentarEmitirAutomaticamenteAsync(matricula.Id);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
        Assert.Empty(context.Notificacoes.Where(n => n.UsuarioId == aluno.Id));
    }

    [Fact]
    public async Task TentarEmitirAutomaticamenteAsync_ChamadoDuasVezes_NaoDuplicaEmissaoNemNotificacao()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var notificacaoService = new NotificacaoService(context, Microsoft.Extensions.Logging.Abstractions.NullLogger<NotificacaoService>.Instance);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), notificacaoService: notificacaoService);

        await service.TentarEmitirAutomaticamenteAsync(matricula.Id);
        var dataDaPrimeiraChamada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id).CertificadoEmitidoEm;

        await service.TentarEmitirAutomaticamenteAsync(matricula.Id);
        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);

        Assert.Equal(dataDaPrimeiraChamada, matriculaAtualizada.CertificadoEmitidoEm);
        Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == aluno.Id));
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_NovaEmissaoNoLote_Notifica()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var notificacaoService = new NotificacaoService(context, Microsoft.Extensions.Logging.Abstractions.NullLogger<NotificacaoService>.Instance);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), notificacaoService: notificacaoService);

        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(1, resultado.Emitidos);
        var notificacao = Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == aluno.Id));
        Assert.Equal(TipoNotificacao.CertificadoEmitido, notificacao.Tipo);
    }

    [Fact]
    public async Task EmitirCertificadoAsync_MatriculaDeOutroAluno_LancaKeyNotFoundException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var outroAluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<KeyNotFoundException>(
            () => service.EmitirCertificadoAsync(outroAluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_CursoAcompanhadoNaoEncerrado_LancaArgumentException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.EmitirCertificadoAsync(aluno.Id, matricula.Id));
    }

    [Fact]
    public async Task EmitirCertificadoAsync_CursoAcompanhadoEncerrado_EmiteCertificado()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        contextoDeArranjo.SaveChanges();
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico));
        var resultado = await service.EmitirCertificadoAsync(aluno.Id, matricula.Id);

        Assert.NotNull(resultado.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task ListarCertificadosDoAlunoAsync_RetornaSoOsCertificadosEmitidos()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matriculaComCertificado = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma);
        var matriculaSemCertificado = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 40);

        using var contextoDeEmissao = TestContextFactory.Criar(nomeBanco);
        await new CertificadoService(contextoDeEmissao, new AcessoAcademicoService(contextoDeEmissao)).EmitirCertificadoAsync(aluno.Id, matriculaComCertificado.Id);

        using var contextoDeConsulta = TestContextFactory.Criar(nomeBanco);
        var certificados = (await new CertificadoService(contextoDeConsulta, new AcessoAcademicoService(contextoDeConsulta)).ListarCertificadosDoAlunoAsync(aluno.Id)).ToList();

        Assert.Single(certificados);
        Assert.Equal(matriculaComCertificado.Id, certificados[0].Id);
        Assert.DoesNotContain(certificados, c => c.Id == matriculaSemCertificado.Id);
    }

    [Fact]
    public async Task ObterCertificadoPorCodigoAsync_CodigoValido_RetornaMatricula()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma);

        using var contextoDeEmissao = TestContextFactory.Criar(nomeBanco);
        await new CertificadoService(contextoDeEmissao, new AcessoAcademicoService(contextoDeEmissao)).EmitirCertificadoAsync(aluno.Id, matricula.Id);

        using var contextoDeConsulta = TestContextFactory.Criar(nomeBanco);
        var resultado = await new CertificadoService(contextoDeConsulta, new AcessoAcademicoService(contextoDeConsulta)).ObterCertificadoPorCodigoAsync(matricula.CodigoRegistro);

        Assert.Equal(matricula.Id, resultado.Id);
    }

    [Fact]
    public async Task ObterCertificadoPorCodigoAsync_CertificadoNuncaEmitido_LancaKeyNotFoundException()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<KeyNotFoundException>(
            () => service.ObterCertificadoPorCodigoAsync(matricula.CodigoRegistro));
    }

    [Fact]
    public async Task ObterCertificadoPorCodigoAsync_CodigoInexistente_LancaKeyNotFoundException()
    {
        var context = TestContextFactory.Criar();
        var service = new CertificadoService(context, new AcessoAcademicoService(context));

        await Assert.ThrowsAsync<KeyNotFoundException>(
            () => service.ObterCertificadoPorCodigoAsync("CODIGO-QUE-NAO-EXISTE"));
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_AlunoComCemPorCentoENotaSete_EmiteCertificado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(7, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(7m);
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(1, resultado.Emitidos);
        Assert.Equal(0, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.NotNull(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Theory]
    [InlineData(6.99)]
    public async Task EmitirCertificadosDoCursoAsync_NotaAbaixoDoMinimo_NaoEmiteFicaBloqueado(decimal notaFinal)
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(notaFinal, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(notaFinal);
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_ProgressoAbaixoDeCemPorCento_NaoEmiteFicaBloqueado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 80);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_AvaliacaoPublicadaSemCorrecao_NaoEmiteFicaBloqueado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Exercicio Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Exercicio };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_PagamentoPendente_NaoEmiteFicaBloqueado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Preco = 500;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_CursoSoComQuizSemAvaliacaoFormal_EmiteComCemPorCentoSemExigirNota()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(1, resultado.Emitidos);
        Assert.Equal(0, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.NotNull(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EmitirCertificadosDoCursoAsync_ChamadoDuasVezes_MantemADataDeQuemJaTinhaCertificado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var service = new CertificadoService(context, new AcessoAcademicoService(context));
        var primeiroResultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);
        var primeiraData = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id).CertificadoEmitidoEm;

        var segundoResultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);
        var segundaData = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id).CertificadoEmitidoEm;

        Assert.Equal(1, primeiroResultado.Emitidos);
        Assert.Equal(0, segundoResultado.Emitidos);
        Assert.Equal(primeiraData, segundaData);
    }

    private static IConfiguration CriarConfiguracaoAprovacaoSimulada(bool habilitada) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["RecursosTeste:AprovacaoCertificadoSimulada"] = habilitada ? "true" : "false"
            })
            .Build();

    // Mesmo cenario de EmitirCertificadosDoCursoAsync_NotaAbaixoDoMinimo_NaoEmiteFicaBloqueado,
    // so que com o modo de teste habilitado em ambiente Development - a
    // avaliacao formal ja foi corrigida (nota real 6.99, abaixo do minimo),
    // entao a aprovacao simulada deve liberar o certificado sem alterar a
    // nota real registrada.
    [Fact]
    public async Task ModoDeTeste_NotaAbaixoDoMinimoMasAprovacaoSimuladaHabilitadaEmDevelopment_EmiteCertificadoSemAlterarNotaReal()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        const decimal notaRealBaixa = 6.99m;
        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(notaRealBaixa, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(notaRealBaixa);
        context.SaveChanges();

        var ambienteDesenvolvimento = new AmbienteFalso { EnvironmentName = Environments.Development };
        var configuracaoHabilitada = CriarConfiguracaoAprovacaoSimulada(habilitada: true);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), configuracaoHabilitada, ambienteDesenvolvimento);

        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(1, resultado.Emitidos);
        Assert.Equal(0, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.NotNull(matriculaAtualizada.CertificadoEmitidoEm);
        // Nota real preservada - a aprovacao simulada nunca reescreve NotaFinal.
        Assert.Equal(notaRealBaixa, matriculaAtualizada.NotaFinal);
    }

    // Mesma config/ambiente do teste acima, mas em Production - o hard-block
    // via IHostEnvironment.IsProduction() tem que vencer mesmo com a flag
    // true, exatamente como em produção de verdade (restrição de segurança).
    [Fact]
    public async Task ModoDeTeste_FlagHabilitadaMasAmbienteProduction_NaoEmiteContinuaBloqueado()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(6.99m, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(6.99m);
        context.SaveChanges();

        var ambienteProducao = new AmbienteFalso { EnvironmentName = Environments.Production };
        var configuracaoHabilitada = CriarConfiguracaoAprovacaoSimulada(habilitada: true);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), configuracaoHabilitada, ambienteProducao);

        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    // Aprovacao simulada nunca pode liberar quem nem fez a avaliacao ainda -
    // sem LancamentoNotaAluno nenhum, "avaliacao pendente de correcao"
    // bloqueia independente da flag de teste.
    [Fact]
    public async Task ModoDeTeste_AvaliacaoAindaNaoRealizada_NaoAprovaMesmoComFlagHabilitada()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();
        // Nenhum LancamentoNotaAluno criado - aluno ainda nao fez a prova.

        var ambienteDesenvolvimento = new AmbienteFalso { EnvironmentName = Environments.Development };
        var configuracaoHabilitada = CriarConfiguracaoAprovacaoSimulada(habilitada: true);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), configuracaoHabilitada, ambienteDesenvolvimento);

        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    // Flag desabilitada (padrao) em Development - comportamento tem que ser
    // identico ao de producao: nota abaixo do minimo continua bloqueando.
    [Fact]
    public async Task ModoDeTeste_FlagDesabilitada_ComportamentoIdenticoAoPadrao()
    {
        var context = TestContextFactory.Criar();
        var aluno = CriarAluno(context);
        var curso = CriarCurso(context);
        curso.ModeloCurso = ModeloCurso.Acompanhado;
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma, percentualConclusao: 100);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        // Avaliacao publicada sem questao e tratada como nao publicada pro
        // aluno (defesa pra dados antigos) - precisa de 1 questao pra valer
        // como pendencia real de certificado.
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(6.99m, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(6.99m);
        context.SaveChanges();

        var ambienteDesenvolvimento = new AmbienteFalso { EnvironmentName = Environments.Development };
        var configuracaoDesabilitada = CriarConfiguracaoAprovacaoSimulada(habilitada: false);
        var service = new CertificadoService(context, new AcessoAcademicoService(context), configuracaoDesabilitada, ambienteDesenvolvimento);

        var resultado = await service.EmitirCertificadosDoCursoAsync(curso.Id);

        Assert.Equal(0, resultado.Emitidos);
        Assert.Equal(1, resultado.Bloqueados);
    }

    // ---------- Decisoes F2 e F3 da auditoria de 26/11 ----------
    // F2: o certificado congela nome, titulo e nota na emissao.
    // F3: o Admin pode revogar, com motivo; a verificacao mostra a data.

    [Fact]
    public async Task EmitirCertificadoAsync_CongelaNomeTituloENota_MudancasDepoisNaoAlteram()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        using (var contextoDoServico = TestContextFactory.Criar(nomeBanco))
        {
            await new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico))
                .EmitirCertificadoAsync(aluno.Id, matricula.Id);
        }

        aluno.Nome = "Nome Corrigido Depois";
        curso.Titulo = "Titulo Novo Depois";
        contextoDeArranjo.SaveChanges();

        using var contextoDaVerificacao = TestContextFactory.Criar(nomeBanco);
        var certificado = await new CertificadoService(contextoDaVerificacao, new AcessoAcademicoService(contextoDaVerificacao))
            .ObterCertificadoPorCodigoAsync(matricula.CodigoRegistro);

        Assert.Equal("Aluno Teste", certificado.NomeAlunoCertificado);
        Assert.Equal("Curso Teste", certificado.TituloCursoCertificado);
        Assert.Equal(0m, certificado.NotaFinalCertificado);
    }

    [Fact]
    public async Task RevogarCertificadoAsync_ComMotivo_MarcaRevogadoESituacaoRevogado()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);
        matricula.EmitirCertificado();
        contextoDeArranjo.SaveChanges();

        using (var contextoDoServico = TestContextFactory.Criar(nomeBanco))
        {
            var revogada = await new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico))
                .RevogarCertificadoAsync(matricula.Id, adminId: 99, motivo: "Fraude identificada na prova");

            Assert.NotNull(revogada.CertificadoRevogadoEm);
            Assert.Equal(99, revogada.CertificadoRevogadoPorId);
            Assert.Equal("Fraude identificada na prova", revogada.MotivoRevogacaoCertificado);
        }

        using var contextoDaConsulta = TestContextFactory.Criar(nomeBanco);
        var service = new CertificadoService(contextoDaConsulta, new AcessoAcademicoService(contextoDaConsulta));
        var status = Assert.Single(await service.ListarStatusCertificadosDoAlunoAsync(aluno.Id));
        Assert.Equal("Revogado", status.Situacao);

        var verificado = await service.ObterCertificadoPorCodigoAsync(matricula.CodigoRegistro);
        Assert.NotNull(verificado.CertificadoRevogadoEm);
    }

    [Theory]
    [InlineData("")]
    [InlineData("curt")]
    public async Task RevogarCertificadoAsync_MotivoCurto_LancaArgumentException(string motivo)
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);
        matricula.EmitirCertificado();
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        await Assert.ThrowsAsync<ArgumentException>(() =>
            new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico))
                .RevogarCertificadoAsync(matricula.Id, adminId: 99, motivo: motivo));
    }

    [Fact]
    public async Task RevogarCertificadoAsync_SemCertificadoOuJaRevogado_LancaInvalidOperation()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);

        using (var contextoSemCertificado = TestContextFactory.Criar(nomeBanco))
        {
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                new CertificadoService(contextoSemCertificado, new AcessoAcademicoService(contextoSemCertificado))
                    .RevogarCertificadoAsync(matricula.Id, adminId: 99, motivo: "Motivo valido aqui"));
        }

        matricula.EmitirCertificado();
        matricula.RevogarCertificado(99, "Primeira revogacao");
        contextoDeArranjo.SaveChanges();

        using var contextoJaRevogado = TestContextFactory.Criar(nomeBanco);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new CertificadoService(contextoJaRevogado, new AcessoAcademicoService(contextoJaRevogado))
                .RevogarCertificadoAsync(matricula.Id, adminId: 99, motivo: "Segunda revogacao"));
    }

    [Fact]
    public async Task TentarEmitirAutomaticamenteAsync_CertificadoRevogado_NaoReemite()
    {
        var nomeBanco = Guid.NewGuid().ToString();
        using var contextoDeArranjo = TestContextFactory.Criar(nomeBanco);
        var aluno = CriarAluno(contextoDeArranjo);
        var curso = CriarCurso(contextoDeArranjo);
        var turma = CriarTurma(contextoDeArranjo, curso.Id);
        var matricula = CriarMatriculaAprovada(contextoDeArranjo, aluno, curso, turma, percentualConclusao: 100);
        matricula.EmitirCertificado();
        var emitidoEm = matricula.CertificadoEmitidoEm;
        matricula.RevogarCertificado(99, "Erro na emissao");
        contextoDeArranjo.SaveChanges();

        using var contextoDoServico = TestContextFactory.Criar(nomeBanco);
        await new CertificadoService(contextoDoServico, new AcessoAcademicoService(contextoDoServico))
            .TentarEmitirAutomaticamenteAsync(matricula.Id);

        var depois = contextoDoServico.Matriculas.Single(m => m.Id == matricula.Id);
        Assert.Equal(emitidoEm, depois.CertificadoEmitidoEm);
        Assert.NotNull(depois.CertificadoRevogadoEm);
    }
}
