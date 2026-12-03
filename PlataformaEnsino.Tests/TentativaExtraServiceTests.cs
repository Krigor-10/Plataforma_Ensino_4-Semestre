using Microsoft.Extensions.Logging.Abstractions;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.Models;
using PlataformaEnsino.API.Repositories;
using PlataformaEnsino.API.Services;

namespace PlataformaEnsino.Tests;

internal static class AvaliacaoServiceParaTeste
{
    public static AvaliacaoService Criar(PlataformaContext context) => new(
        context,
        new ProgressoAlunoService(context, new AcessoAcademicoService(context)),
        new NotificacaoService(context, NullLogger<NotificacaoService>.Instance),
        new AcessoAcademicoService(context),
        // A listagem do aluno nao usa armazenamento, extrator nem IA.
        null!,
        null!,
        null!,
        new CursoService(
            context,
            new GenericRepository<Curso>(context),
            new GenericRepository<Coordenador>(context),
            new NotificacaoService(context, NullLogger<NotificacaoService>.Instance),
            new CertificadoService(context, new AcessoAcademicoService(context))));
}

// Tentativa extra paga (30/11, docs/historico/tentativa-extra/): Prova/Exercicio com
// todas as tentativas usadas e melhor nota < 7,0 -> o aluno compra ate 2
// tentativas a mais, pelo preco unico do Admin.
public class TentativaExtraServiceTests
{
    private sealed record Cenario(PlataformaContext Context, Aluno Aluno, Matricula Matricula, Avaliacao Avaliacao);

    private static Cenario CriarCenario(decimal notaDaTentativa = 4m, TipoAvaliacao tipo = TipoAvaliacao.Prova, int tentativasFeitas = 1)
    {
        var context = TestContextFactory.Criar();
        var aluno = new Aluno { Nome = "Aluno Teste", Email = $"{Guid.NewGuid():N}@teste.local", Cpf = "11122233344", Matricula = "MAT-0001" };
        aluno.ConfigurarAcesso("Aluno", "hash-fake");
        context.Alunos.Add(aluno);
        // Curso gratuito: o acesso fica liberado sem pagamento (vale em todos
        // os cursos, inclusive Gratuito - decisao do usuario).
        var curso = new Curso { Titulo = "Curso Teste", CodigoRegistro = "CUR-0001" };
        context.Cursos.Add(curso);
        context.SaveChanges();

        var matricula = new Matricula { AlunoId = aluno.Id, CursoId = curso.Id, CodigoRegistro = $"MAT-{Guid.NewGuid():N}"[..16] };
        matricula.DefinirValorNaMatricula(0);
        matricula.Aprovar();
        context.Matriculas.Add(matricula);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TipoAvaliacao = tipo };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.DefinirTentativasPermitidas(1);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });

        for (var numero = 1; numero <= tentativasFeitas; numero++)
        {
            var tentativa = new TentativaAvaliacao { AvaliacaoId = avaliacao.Id, MatriculaId = matricula.Id };
            tentativa.Iniciar(numero);
            tentativa.MarcarEnvio();
            tentativa.MarcarCorrecao(notaDaTentativa);
            context.TentativasAvaliacao.Add(tentativa);
        }

        context.SaveChanges();
        return new Cenario(context, aluno, matricula, avaliacao);
    }

    [Fact]
    public async Task ComprarAsync_Reprovado_RegistraAExtraPeloPrecoPadrao()
    {
        var cenario = CriarCenario();

        var compra = await new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id);

        Assert.Equal(1, compra.Numero);
        Assert.Equal(ConfiguracaoComercial.PrecoTentativaExtraPadrao, compra.Valor);
        Assert.Single(cenario.Context.TentativasExtrasCompradas);
    }

    [Fact]
    public async Task ComprarAsync_UsaOPrecoDefinidoPeloAdmin()
    {
        var cenario = CriarCenario();
        var service = new TentativaExtraService(cenario.Context);
        await service.AtualizarPrecoAsync(14.5m);

        var compra = await service.ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id);

        Assert.Equal(14.5m, compra.Valor);
    }

    [Fact]
    public async Task ComprarAsync_NotaSeteOuMais_LancaInvalidOperation()
    {
        var cenario = CriarCenario(notaDaTentativa: 7m);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id));
    }

    [Fact]
    public async Task ComprarAsync_Quiz_LancaInvalidOperation()
    {
        var cenario = CriarCenario(tipo: TipoAvaliacao.Quiz);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id));
    }

    [Fact]
    public async Task ComprarAsync_AindaComTentativaDisponivel_LancaInvalidOperation()
    {
        var cenario = CriarCenario(tentativasFeitas: 0);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id));
    }

    [Fact]
    public async Task ComprarAsync_ExtraCompradaAindaNaoUsada_NaoDeixaComprarOutra()
    {
        var cenario = CriarCenario();
        var service = new TentativaExtraService(cenario.Context);
        await service.ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id));
    }

    [Fact]
    public async Task ComprarAsync_DepoisDeUsarAsDuasExtras_LancaInvalidOperation()
    {
        // 1 tentativa normal + 2 extras compradas e usadas, todas abaixo de 7.
        var cenario = CriarCenario(tentativasFeitas: 3);
        cenario.Context.TentativasExtrasCompradas.Add(TentativaExtraComprada.Registrar(cenario.Matricula.Id, cenario.Avaliacao.Id, 1, 9.9m));
        cenario.Context.TentativasExtrasCompradas.Add(TentativaExtraComprada.Registrar(cenario.Matricula.Id, cenario.Avaliacao.Id, 2, 9.9m));
        cenario.Context.SaveChanges();

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id));
        Assert.Contains("2 tentativas extras", erro.Message);
    }

    [Fact]
    public async Task ListarAvaliacoesDoAluno_MarcaReprovadaESomaAExtraNoLimite()
    {
        var cenario = CriarCenario();
        var avaliacaoService = AvaliacaoServiceParaTeste.Criar(cenario.Context);

        var antes = (await avaliacaoService.ListarAvaliacoesPorAlunoAsync(cenario.Aluno.Id)).Single();
        Assert.True(antes.Reprovada);
        Assert.True(antes.PodeComprarTentativaExtra);
        Assert.Equal(0, antes.TentativasRestantes);
        Assert.Equal(ConfiguracaoComercial.PrecoTentativaExtraPadrao, antes.PrecoTentativaExtra);

        await new TentativaExtraService(cenario.Context).ComprarAsync(cenario.Avaliacao.Id, cenario.Aluno.Id);

        var depois = (await avaliacaoService.ListarAvaliacoesPorAlunoAsync(cenario.Aluno.Id)).Single();
        Assert.False(depois.Reprovada);
        Assert.Equal(1, depois.TentativasRestantes);
        Assert.Equal(2, depois.TentativasPermitidas);
        Assert.Equal(1, depois.TentativasExtrasCompradas);
    }

    [Fact]
    public async Task AtualizarPrecoAsync_ValorInvalido_LancaArgumentException()
    {
        var cenario = CriarCenario();

        await Assert.ThrowsAsync<ArgumentException>(() => new TentativaExtraService(cenario.Context).AtualizarPrecoAsync(0));
    }
}
