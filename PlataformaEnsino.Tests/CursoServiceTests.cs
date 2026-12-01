using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Models;
using PlataformaEnsino.API.Repositories;
using PlataformaEnsino.API.Services;
using Xunit;

namespace PlataformaEnsino.Tests;

public class CursoServiceTests
{
    private static CursoService CriarService(PlataformaContext context) => new(
        context,
        new GenericRepository<Curso>(context),
        new GenericRepository<Coordenador>(context),
        new NotificacaoService(context, NullLogger<NotificacaoService>.Instance),
        new CertificadoService(context, new AcessoAcademicoService(context)));

    private static Professor CriarProfessor(PlataformaContext context)
    {
        var professor = new Professor
        {
            Nome = "Professor Teste",
            Email = $"{Guid.NewGuid():N}@teste.local",
            Cpf = "11122233344",
            Telefone = "11999990000",
            Cep = "01001-000",
            Rua = "Rua Teste",
            Numero = "1",
            Bairro = "Centro",
            Cidade = "Sao Paulo",
            Estado = "SP",
            Especialidade = "Testes",
            CodigoRegistro = $"PROF-{Guid.NewGuid():N}"[..10]
        };
        professor.ConfigurarAcesso("Professor", "hash-fake");

        context.Professores.Add(professor);
        context.SaveChanges();
        return professor;
    }

    private static Coordenador CriarCoordenador(PlataformaContext context)
    {
        var coordenador = new Coordenador
        {
            Nome = "Coordenador Teste",
            Email = $"{Guid.NewGuid():N}@teste.local",
            Cpf = "33344455566",
            Telefone = "11999990000",
            Cep = "01001-000",
            Rua = "Rua Teste",
            Numero = "1",
            Bairro = "Centro",
            Cidade = "Sao Paulo",
            Estado = "SP",
            CodigoRegistro = $"COORD-{Guid.NewGuid():N}"[..10]
        };
        coordenador.ConfigurarAcesso("Coordenador", "hash-fake");

        context.Coordenadores.Add(coordenador);
        context.SaveChanges();
        return coordenador;
    }

    private static Curso CriarCurso(PlataformaContext context, ModeloCurso modeloCurso, int? coordenadorId = null)
    {
        var curso = new Curso
        {
            Titulo = "Curso Teste",
            CodigoRegistro = $"CUR-{Guid.NewGuid():N}"[..9],
            ModeloCurso = modeloCurso,
            CoordenadorId = coordenadorId
        };
        context.Cursos.Add(curso);
        context.SaveChanges();
        return curso;
    }

    // Pacote 7 da auditoria de 26/11: publicar exige pelo menos 1 conteudo
    // publicado no curso.
    private static void CriarConteudoPublicado(PlataformaContext context, int cursoId)
    {
        var conteudo = new ConteudoDidatico { Titulo = "Aula publicada", PesoProgresso = 1 };
        conteudo.DefinirProfessorAutor(1);
        conteudo.DefinirCurso(cursoId);
        conteudo.DefinirStatusPublicacao(StatusPublicacao.Publicado);
        context.ConteudosDidaticos.Add(conteudo);
        context.SaveChanges();
    }

    private static void CriarAvaliacaoComQuestao(
        PlataformaContext context, int cursoId, TipoQuestao tipoQuestao, bool publicada = true)
    {
        var avaliacao = new Avaliacao { Titulo = "Prova", TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirAutor(1);
        avaliacao.DefinirCurso(cursoId);
        if (publicada)
        {
            avaliacao.Publicar();
        }
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1, TipoQuestao = tipoQuestao });
        context.SaveChanges();
    }

    // Curso pronto: professor concluiu e coordenador encerrou.
    private static async Task<Curso> CriarCursoEncerradoAsync(
        PlataformaContext context, CursoService service, ModeloCurso modeloCurso)
    {
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, modeloCurso, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        return curso;
    }

    private static void VincularProfessorCurso(PlataformaContext context, int professorId, int cursoId)
    {
        context.ProfessoresCursos.Add(new ProfessorCurso { ProfessorId = professorId, CursoId = cursoId });
        context.SaveChanges();
    }

    private static Admin CriarAdmin(PlataformaContext context)
    {
        var admin = new Admin
        {
            Nome = "Admin Teste",
            Email = $"{Guid.NewGuid():N}@teste.local",
            Cpf = "77788899900"
        };
        admin.ConfigurarAcesso("Admin", "hash-fake");

        context.Admins.Add(admin);
        context.SaveChanges();
        return admin;
    }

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

    private static Turma CriarTurma(PlataformaContext context, int cursoId)
    {
        var turma = new Turma { NomeTurma = "Turma Teste", CodigoRegistro = $"TUR-{Guid.NewGuid():N}"[..9], CursoId = cursoId };
        context.Turmas.Add(turma);
        context.SaveChanges();
        return turma;
    }

    private static Matricula CriarMatriculaAprovada(PlataformaContext context, Aluno aluno, Curso curso, Turma turma)
    {
        var matricula = new Matricula
        {
            AlunoId = aluno.Id,
            CursoId = curso.Id,
            CodigoRegistro = $"MAT-{Guid.NewGuid():N}"[..16]
        };
        matricula.VincularTurma(turma.Id);
        matricula.AprovarComTurma(turma.Id, curso.Id);
        context.Matriculas.Add(matricula);
        context.SaveChanges();

        context.ProgressosCursosAlunos.Add(new ProgressoCursoAluno
        {
            MatriculaId = matricula.Id,
            CursoId = curso.Id,
            PercentualConclusao = 100
        });
        context.SaveChanges();

        return matricula;
    }

    [Theory]
    [InlineData(0, ModeloCurso.Gratuito)]
    [InlineData(150, ModeloCurso.PagoPacote)]
    public async Task CriarCursoAsync_SemModeloInformado_InfereAPartirDoPreco(decimal preco, ModeloCurso esperado)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);

        var curso = await service.CriarCursoAsync(new CriarCursoDto { Titulo = "Curso", Preco = preco }, criadoPorId: 1);

        Assert.Equal(esperado, curso.ModeloCurso);
    }

    [Fact]
    public async Task AtualizarCursoAsync_GratuitoTiradoDoCatalogoViraAcompanhado_LimpaPublicacaoEDestravaEdicao()
    {
        // O caso do Python (27/11): Gratuito em montagem marcado como publicado.
        // Publicado nao troca de modelo; tirado do catalogo, troca e a marca sai.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);
        curso.PublicarParaVenda();
        context.SaveChanges();

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = curso.Titulo,
            Preco = 0,
            ModeloCurso = ModeloCurso.Acompanhado
        }));

        curso.DespublicarDaVenda();
        context.SaveChanges();

        var atualizado = await service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = curso.Titulo,
            Preco = 0,
            ModeloCurso = ModeloCurso.Acompanhado
        });

        Assert.Null(atualizado.PublicadoParaVendaEm);
        Assert.Null(atualizado.RetiradoDaVendaEm);
        Assert.True(atualizado.AceitaEdicao());
        Assert.True(atualizado.DisponivelParaNovosAlunos);
    }

    [Theory]
    [InlineData(ModeloCurso.Gratuito, 50)]
    [InlineData(ModeloCurso.PagoPacote, 0)]
    public async Task AtualizarCursoAsync_PrecoQueNaoBateComOModelo_LancaArgumentException(ModeloCurso modelo, decimal preco)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, modelo);

        await Assert.ThrowsAsync<ArgumentException>(() => service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = curso.Titulo,
            Preco = preco,
            ModeloCurso = modelo
        }));
    }

    [Theory]
    [InlineData(ModeloCurso.Gratuito, 50)]
    [InlineData(ModeloCurso.PagoPacote, 0)]
    public async Task CriarCursoAsync_PrecoQueNaoBateComOModelo_LancaArgumentException(ModeloCurso modelo, decimal preco)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);

        await Assert.ThrowsAsync<ArgumentException>(() => service.CriarCursoAsync(new CriarCursoDto
        {
            Titulo = "Curso novo",
            Preco = preco,
            ModeloCurso = modelo
        }, 1));
    }

    [Fact]
    public async Task AtualizarCursoAsync_AcompanhadoEncerradoNaoViraPagoPelaEdicao()
    {
        // Converter e pela janela "Preparar para venda" (DefinirPacoteAsync),
        // que registra a origem e confere as questoes dissertativas.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = curso.Titulo,
            Preco = 99.9m,
            ModeloCurso = ModeloCurso.PagoPacote
        }));
        Assert.Equal(ModeloCurso.Acompanhado, context.Cursos.AsNoTracking().Single(c => c.Id == curso.Id).ModeloCurso);
    }

    [Fact]
    public async Task AtualizarCursoAsync_EmMontagemTrocaDeModelo()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado);

        var atualizado = await service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = curso.Titulo,
            Preco = 0,
            ModeloCurso = ModeloCurso.Gratuito
        });

        Assert.Equal(ModeloCurso.Gratuito, atualizado.ModeloCurso);
    }

    [Fact]
    public async Task DevolverPagoAoProfessorComoAdminAsync_PagoSemCoordenadorTiradoDaVenda_Destrava()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        curso.ConcluirPeloProfessor(1);
        curso.PublicarParaVenda();
        curso.DespublicarDaVenda();
        context.SaveChanges();
        Assert.False(curso.AceitaEdicao());

        await service.DevolverPagoAoProfessorComoAdminAsync(curso.Id, "corrigir aula 2");

        var noBanco = context.Cursos.AsNoTracking().Single(c => c.Id == curso.Id);
        Assert.True(noBanco.AceitaEdicao());
        Assert.Null(noBanco.RetiradoDaVendaEm);
        Assert.Equal(SituacaoCurso.EmAndamento, SituacaoCurso.Calcular(noBanco));
    }

    [Theory]
    [InlineData(ModeloCurso.Acompanhado)]
    [InlineData(ModeloCurso.Gratuito)]
    public async Task DevolverPagoAoProfessorComoAdminAsync_ForaDoPago_LancaInvalidOperationException(ModeloCurso modelo)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, modelo);
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DevolverPagoAoProfessorComoAdminAsync(curso.Id, null));
    }

    [Fact]
    public void Reabrir_CursoQueJaFoiVendido_VoltaAoCicloNormal()
    {
        // Antes ficava "Fora de venda" durante todo o novo ciclo.
        var curso = new Curso { Titulo = "x", ModeloCurso = ModeloCurso.Gratuito };
        curso.ConcluirPeloProfessor(1);
        curso.Encerrar(3);
        curso.PublicarParaVenda();
        curso.DespublicarDaVenda();
        Assert.Equal(SituacaoCurso.ForaDeVenda, SituacaoCurso.Calcular(curso));

        curso.Reabrir();
        curso.DesfazerConclusao();
        Assert.Equal(SituacaoCurso.EmAndamento, SituacaoCurso.Calcular(curso));

        curso.ConcluirPeloProfessor(1);
        Assert.Equal(SituacaoCurso.AguardandoCoordenador, SituacaoCurso.Calcular(curso));
    }

    [Fact]
    public async Task AtualizarCursoAsync_PagoPublicadoContinuaPublicado()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        curso.PublicarParaVenda();
        context.SaveChanges();

        var atualizado = await service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = "Titulo novo",
            Preco = 49.9m,
            ModeloCurso = ModeloCurso.PagoPacote
        });

        Assert.NotNull(atualizado.PublicadoParaVendaEm);
    }

    [Fact]
    public async Task CriarCursoAsync_ComModeloInformado_RespeitaOValorExplicito()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);

        var curso = await service.CriarCursoAsync(
            new CriarCursoDto { Titulo = "Curso Acompanhado", Preco = 0, ModeloCurso = ModeloCurso.Acompanhado },
            criadoPorId: 1);

        Assert.Equal(ModeloCurso.Acompanhado, curso.ModeloCurso);
    }

    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_ProfessorVinculado_MarcaConclusaoENotificaCoordenador()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.ConcluidoPeloProfessorEm);
        Assert.Equal(professor.Id, cursoAtualizado.ConcluidoPeloProfessorId);

        var notificacoes = context.Notificacoes.Where(n => n.UsuarioId == coordenador.Id).ToList();
        Assert.Single(notificacoes);
    }

    // Decisao D9 da auditoria de 26/11: sem coordenador ninguem encerra o
    // curso depois, entao o professor nao conclui.
    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_CursoSemCoordenador_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado);
        VincularProfessorCurso(context, professor.Id, curso.Id);

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id));
        Assert.Contains("coordenador", erro.Message);
    }

    // Pacote 6 da auditoria de 26/11: situacao unica do curso.
    [Fact]
    public void Situacao_SegueAOrdemUnica_EmAndamentoAguardandoEncerradoAVendaForaDeVenda()
    {
        var acompanhado = new Curso { Titulo = "A", ModeloCurso = ModeloCurso.Acompanhado };
        Assert.Equal(SituacaoCurso.EmAndamento, acompanhado.Situacao);

        acompanhado.ConcluirPeloProfessor(1);
        Assert.Equal(SituacaoCurso.AguardandoCoordenador, acompanhado.Situacao);

        acompanhado.Encerrar(2);
        Assert.Equal(SituacaoCurso.Encerrado, acompanhado.Situacao);

        var gratuito = new Curso { Titulo = "G", ModeloCurso = ModeloCurso.Gratuito };
        gratuito.ConcluirPeloProfessor(1);
        Assert.Equal(SituacaoCurso.AguardandoCoordenador, gratuito.Situacao);
        gratuito.PublicarParaVenda();
        Assert.Equal(SituacaoCurso.NoCatalogo, gratuito.Situacao);

        var pacoteDireto = new Curso { Titulo = "P", ModeloCurso = ModeloCurso.PagoPacote, Preco = 10m };
        Assert.Equal(SituacaoCurso.EmAndamento, pacoteDireto.Situacao);
        pacoteDireto.ConcluirPeloProfessor(1);
        Assert.Equal(SituacaoCurso.ProntoParaPublicar, pacoteDireto.Situacao);

        pacoteDireto.PublicarParaVenda();
        Assert.Equal(SituacaoCurso.AVenda, pacoteDireto.Situacao);

        pacoteDireto.DespublicarDaVenda();
        Assert.NotNull(pacoteDireto.RetiradoDaVendaEm);
        Assert.Equal(SituacaoCurso.ForaDeVenda, pacoteDireto.Situacao);

        pacoteDireto.PublicarParaVenda();
        Assert.Null(pacoteDireto.RetiradoDaVendaEm);
        Assert.Equal(SituacaoCurso.AVenda, pacoteDireto.Situacao);
    }

    [Fact]
    public void DespublicarDaVenda_CursoNuncaPublicado_NaoMarcaComoRetirado()
    {
        var curso = new Curso { Titulo = "P", ModeloCurso = ModeloCurso.PagoPacote };

        curso.DespublicarDaVenda();

        Assert.Null(curso.RetiradoDaVendaEm);
        Assert.Equal(SituacaoCurso.EmAndamento, curso.Situacao);
    }

    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_ProfessorNaoVinculado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id));
    }

    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_PagoJaPublicado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        curso.PublicarParaVenda();
        context.SaveChanges();
        VincularProfessorCurso(context, professor.Id, curso.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id));
    }

    // Pacote 7 (decisao D11): o Pago criado direto e concluido pelo professor
    // sem coordenador e vai direto ao Admin ("Pronto para publicar").
    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_PagoCriadoDireto_ConcluiSemCoordenadorENotificaAdmins()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var admin = CriarAdmin(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        VincularProfessorCurso(context, professor.Id, curso.Id);

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Equal(SituacaoCurso.ProntoParaPublicar, cursoAtualizado.Situacao);
        Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == admin.Id));
    }

    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_CursoGratuito_MarcaConclusaoENotificaCoordenador()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.ConcluidoPeloProfessorEm);
        Assert.Equal(professor.Id, cursoAtualizado.ConcluidoPeloProfessorId);
    }

    [Fact]
    public async Task EncerrarCursoAsync_FluxoCompleto_EncerraComSucesso()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.EncerradoEm);
        Assert.Equal(coordenador.Id, cursoAtualizado.EncerradoPorId);
    }

    // Item 3 da auditoria de 28/11 (decisao G.4): quem fica sem certificado
    // no encerramento recebe "Curso encerrado" com o que falta.
    [Fact]
    public async Task EncerrarCursoAsync_AlunoComPendencia_RecebeCursoEncerradoComOQueFalta()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var turma = CriarTurma(context, curso.Id);
        var aluno = CriarAluno(context);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);
        // Pendencia real: o aluno ainda nao terminou o conteudo (60%).
        context.ProgressosCursosAlunos.Single(p => p.MatriculaId == matricula.Id).PercentualConclusao = 60;
        var alunoCompleto = CriarAluno(context);
        var matriculaCompleta = CriarMatriculaAprovada(context, alunoCompleto, curso, turma);
        context.SaveChanges();
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        // Quem cumpriu tudo ganha o certificado e NAO recebe "Curso encerrado".
        Assert.DoesNotContain(context.Notificacoes, n => n.UsuarioId == alunoCompleto.Id && n.Tipo == TipoNotificacao.CursoEncerrado);
        Assert.NotNull(context.Matriculas.Single(m => m.Id == matriculaCompleta.Id).CertificadoEmitidoEm);
        var aviso = Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == aluno.Id && n.Tipo == TipoNotificacao.CursoEncerrado));
        Assert.Contains("Para receber o certificado:", aviso.Mensagem);
    }

    [Fact]
    public async Task EncerrarCursoAsync_SemConclusaoDoProfessor_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.EncerrarCursoAsync(curso.Id, coordenador.Id));
    }

    [Fact]
    public async Task EncerrarCursoAsync_CursoGratuito_EncerraComSucesso()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.EncerradoEm);
        Assert.Equal(coordenador.Id, cursoAtualizado.EncerradoPorId);
    }

    [Fact]
    public async Task EncerrarCursoAsync_CursoGratuitoComAlunoElegivel_NaoEmiteCertificadoEmLote()
    {
        // Achado 3 do plano: so Acompanhado dispara a emissao automatica em
        // lote no encerramento - Gratuito segue a regra normal de pendencias
        // (o aluno so recebe quando pedir/alguem checar, nao em massa aqui).
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var aluno = CriarAluno(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EncerrarCursoAsync_NotificaTodosOsAdminsComLinkDoCursoEspecifico()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var admin1 = CriarAdmin(context);
        var admin2 = CriarAdmin(context);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var notificacoes = context.Notificacoes
            .Where(n => n.Tipo == TipoNotificacao.CursoEncerrado)
            .ToList();
        Assert.Equal(2, notificacoes.Count);
        Assert.All(notificacoes, n => Assert.Equal($"/app/cursos/{curso.Id}", n.Link));
        Assert.Contains(notificacoes, n => n.UsuarioId == admin1.Id);
        Assert.Contains(notificacoes, n => n.UsuarioId == admin2.Id);
    }

    [Fact]
    public async Task EncerrarCursoAsync_CoordenadorNaoResponsavel_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenadorDono = CriarCoordenador(context);
        var outroCoordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenadorDono.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.EncerrarCursoAsync(curso.Id, outroCoordenador.Id));
    }

    [Fact]
    public async Task ReabrirCursoAsync_CursoEncerrado_LimpaEncerramentoEDesfazConclusao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Null(cursoAtualizado.EncerradoEm);
        Assert.Null(cursoAtualizado.EncerradoPorId);
        // Decisao "Travar + devolver" (PROMPT-agente-progresso-e-trava-ao-concluir.md,
        // Parte A): reabrir Gratuito/Acompanhado tambem devolve ao professor -
        // senao o curso ficaria "Aguardando encerramento" pra sempre e o
        // professor nunca conseguiria concluir de novo.
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorEm);
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorId);
    }

    [Fact]
    public async Task ReabrirCursoAsync_CursoGratuitoEncerrado_LimpaEncerramentoEDesfazConclusao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Null(cursoAtualizado.EncerradoEm);
        Assert.Null(cursoAtualizado.EncerradoPorId);
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorEm);
    }

    [Fact]
    public async Task ReabrirCursoAsync_PagoPacoteAVenda_LancaInvalidOperationComMensagemCorreta()
    {
        // Correcao Adendo 2 item 1: o pacote ja esta sendo vendido, entao
        // reabrir (e permitir edicao) por baixo dos pes de quem comprou e
        // bloqueado at ele ser tirado da venda.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        await service.PublicarParaVendaAsync(curso.Id);

        var excecao = await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.ReabrirCursoAsync(curso.Id, coordenador.Id));

        Assert.Equal("Tire o curso da venda/do catálogo antes de reabrir.", excecao.Message);
    }

    [Fact]
    public async Task ReabrirCursoAsync_PagoPacoteForaDaVenda_Funciona()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        await service.PublicarParaVendaAsync(curso.Id);
        await service.DespublicarDaVendaAsync(curso.Id);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Null(cursoAtualizado.EncerradoEm);
        // Pacote 7: reabrir desfaz a conclusao tambem no Pago (senao ficaria
        // travado, ver Curso.AceitaEdicao).
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorEm);
    }

    [Fact]
    public async Task EncerrarCursoAsync_AlunoComRequisitosCumpridos_EmiteCertificadoAutomaticamente()
    {
        // Regra de negocio: o aluno nunca pede o certificado - o encerramento
        // do coordenador e o gatilho da emissao automatica (ver
        // ICertificadoService.EmitirCertificadosDoCursoAsync).
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var aluno = CriarAluno(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.NotNull(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task EncerrarCursoAsync_AlunoComNotaAbaixoDoMinimo_NaoEmiteCertificado()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var aluno = CriarAluno(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);

        var avaliacao = new Avaliacao { Titulo = "Prova Final", TurmaId = turma.Id, TipoAvaliacao = TipoAvaliacao.Prova };
        avaliacao.DefinirCurso(curso.Id);
        avaliacao.Publicar();
        context.Avaliacoes.Add(avaliacao);
        context.SaveChanges();
        context.QuestoesPublicadas.Add(new QuestaoPublicada { AvaliacaoId = avaliacao.Id, Ordem = 1 });
        context.SaveChanges();

        var lancamento = new LancamentoNotaAluno { MatriculaId = matricula.Id, AvaliacaoId = avaliacao.Id };
        lancamento.RegistrarCorrecao(5, 1, OrigemCorrecaoNota.Automatica);
        context.LancamentosNotasAlunos.Add(lancamento);
        matricula.LancarNotaFinal(5m);
        context.SaveChanges();

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var matriculaAtualizada = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Null(matriculaAtualizada.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task ReabrirCursoAsync_MatriculaComCertificadoJaEmitido_NaoApagaCertificado()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var aluno = CriarAluno(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var certificadoEmitidoEm = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id).CertificadoEmitidoEm;
        Assert.NotNull(certificadoEmitidoEm);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        var matriculaAposReabrir = context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id);
        Assert.Equal(certificadoEmitidoEm, matriculaAposReabrir.CertificadoEmitidoEm);
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_CursoAcompanhadoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.GarantirCursoAbertoParaEdicaoAsync(curso.Id));
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_CursoGratuitoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.GarantirCursoAbertoParaEdicaoAsync(curso.Id));
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_CursoPagoPacoteEncerrado_LancaInvalidOperation()
    {
        // O pacote travado (achado 10 do plano) tambem bloqueia edicao - mesma
        // regra de qualquer outro modelo com EncerradoEm preenchido.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.GarantirCursoAbertoParaEdicaoAsync(curso.Id));
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_CursoPagoPacoteSemEncerramento_NuncaBloqueia()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);

        await service.GarantirCursoAbertoParaEdicaoAsync(curso.Id);
    }

    [Theory]
    [InlineData(ModeloCurso.Acompanhado)]
    [InlineData(ModeloCurso.Gratuito)]
    public async Task GarantirCursoAbertoParaEdicaoAsync_ConcluidoPeloProfessorNaoEncerrado_LancaInvalidOperation(ModeloCurso modeloCurso)
    {
        // Decisao "Travar + devolver": a edicao trava assim que o professor
        // conclui, antes mesmo do coordenador encerrar.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, modeloCurso, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var excecao = await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.GarantirCursoAbertoParaEdicaoAsync(curso.Id));

        Assert.Contains("aguardando o encerramento", excecao.Message);
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_PacoteConvertidoTiradoDaVendaEReaberto_DesfazConclusaoEAceitaEdicao()
    {
        // Pacote 7 da auditoria de 26/11: reabrir tambem desfaz a conclusao
        // no Pago - senao o curso ficaria travado para sempre (concluido trava).
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        await service.PublicarParaVendaAsync(curso.Id);
        await service.DespublicarDaVendaAsync(curso.Id);
        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Equal(ModeloCurso.PagoPacote, cursoAtualizado.ModeloCurso);
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorEm);

        await service.GarantirCursoAbertoParaEdicaoAsync(curso.Id);
    }

    [Theory]
    [InlineData(ModeloCurso.Acompanhado)]
    [InlineData(ModeloCurso.Gratuito)]
    public async Task DevolverAoProfessorAsync_CursoConcluido_DesfazConclusaoENotificaProfessores(ModeloCurso modeloCurso)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, modeloCurso, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, "Falta corrigir o modulo 2.");

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorEm);
        Assert.Null(cursoAtualizado.ConcluidoPeloProfessorId);

        // Edicao volta a funcionar imediatamente.
        await service.GarantirCursoAbertoParaEdicaoAsync(curso.Id);

        var notificacoes = context.Notificacoes.Where(n => n.UsuarioId == professor.Id).ToList();
        var notificacaoDevolucao = Assert.Single(notificacoes, n => n.Tipo == TipoNotificacao.CursoDevolvidoAoProfessor);
        // Item 1 da auditoria de 28/11: o motivo e gravado (FeedbackCurso) e a
        // notificacao so manda ver na tela do curso do professor.
        Assert.Contains("Veja o motivo na tela do curso", notificacaoDevolucao.Mensagem);
        Assert.Equal($"/app/conteudos/{curso.Id}", notificacaoDevolucao.Link);
        var feedback = Assert.Single(context.FeedbacksCurso.Where(f => f.CursoId == curso.Id));
        Assert.Equal("Falta corrigir o modulo 2.", feedback.MotivoDevolucao);
        Assert.Equal(MomentoFeedbackCurso.Devolucao, feedback.Momento);
        Assert.Null(feedback.Nota);
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_SemMotivo_NotificaSemMotivoNaMensagem()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, motivo: null);

        var notificacao = context.Notificacoes.Single(n => n.UsuarioId == professor.Id && n.Tipo == TipoNotificacao.CursoDevolvidoAoProfessor);
        Assert.DoesNotContain("Motivo:", notificacao.Mensagem);
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_CoordenadorNaoResponsavel_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenadorDono = CriarCoordenador(context);
        var outroCoordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenadorDono.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DevolverAoProfessorAsync(curso.Id, outroCoordenador.Id, null));
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_CursoAindaNaoConcluido_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, null));
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_CursoJaEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, null));
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_PagoPacote_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, null));
    }

    [Fact]
    public async Task ConcluirCursoComoProfessorAsync_AposDevolver_FuncionaDeNovo()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, null);

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.ConcluidoPeloProfessorEm);

        var notificacoesCoordenador = context.Notificacoes
            .Where(n => n.UsuarioId == coordenador.Id && n.Tipo == TipoNotificacao.CursoConcluidoPeloProfessor)
            .ToList();
        Assert.Equal(2, notificacoesCoordenador.Count);
    }

    [Fact]
    public async Task GarantirCursoAbertoParaMatriculaAsync_CursoGratuitoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.GarantirCursoAbertoParaMatriculaAsync(curso.Id));
    }

    [Fact]
    public async Task GarantirCursoAbertoParaMatriculaAsync_CursoPagoPacoteEncerrado_NuncaBloqueia()
    {
        // "So compra o que esta a venda" (Round 3) e quem decide se um
        // PagoPacote pode ser comprado - esta trava nunca entra na jogada pra
        // esse modelo, mesmo com o conteudo travado.
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        curso.Encerrar(coordenadorId: 1);
        context.SaveChanges();

        await service.GarantirCursoAbertoParaMatriculaAsync(curso.Id);
    }

    // ---------- DefinirPacoteAsync ----------

    [Fact]
    public async Task DefinirPacoteAsync_CursoGratuitoEncerrado_TransformaEmPagoPacote()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        var cursoAtualizado = await service.DefinirPacoteAsync(
            curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m, Descricao = "Pacote promocional" });

        Assert.Equal(ModeloCurso.PagoPacote, cursoAtualizado.ModeloCurso);
        Assert.Equal(29.90m, cursoAtualizado.Preco);
        Assert.Equal("Pacote promocional", cursoAtualizado.Descricao);
        // Nao desfaz o encerramento - o pacote continua travado ate alguem reabrir.
        Assert.NotNull(cursoAtualizado.EncerradoEm);
    }

    [Fact]
    public async Task DefinirPacoteAsync_CursoGratuitoNaoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m }));
    }

    // Pacote 8 da auditoria de 26/11 (D1, D4, D8b): conversao.

    [Fact]
    public async Task DefinirPacoteAsync_GratuitoEncerradoViraPago_GuardaModalidadeOriginal()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Gratuito);

        var cursoAtualizado = await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });

        Assert.Equal(ModeloCurso.Gratuito, cursoAtualizado.ModeloCursoOriginal);
    }

    [Fact]
    public async Task DefinirPacoteAsync_AcompanhadoEncerradoViraPago()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);

        var cursoAtualizado = await service.DefinirPacoteAsync(
            curso.Id, new AtualizarPacoteCursoDto { Preco = 59.90m, ModeloDestino = ModeloCurso.PagoPacote });

        Assert.Equal(ModeloCurso.PagoPacote, cursoAtualizado.ModeloCurso);
        Assert.Equal(ModeloCurso.Acompanhado, cursoAtualizado.ModeloCursoOriginal);
        Assert.Equal(59.90m, cursoAtualizado.Preco);
        Assert.NotNull(cursoAtualizado.EncerradoEm);
        Assert.Null(cursoAtualizado.PublicadoParaVendaEm);
    }

    [Fact]
    public async Task DefinirPacoteAsync_AcompanhadoEncerradoViraGratuito_ZeraPrecoEPodePublicar()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);
        curso.Preco = 59.90m;
        context.SaveChanges();
        CriarConteudoPublicado(context, curso.Id);

        var cursoAtualizado = await service.DefinirPacoteAsync(
            curso.Id, new AtualizarPacoteCursoDto { Preco = 0, ModeloDestino = ModeloCurso.Gratuito });
        await service.PublicarParaVendaAsync(curso.Id);

        Assert.Equal(ModeloCurso.Gratuito, cursoAtualizado.ModeloCurso);
        Assert.Equal(ModeloCurso.Acompanhado, cursoAtualizado.ModeloCursoOriginal);
        Assert.Equal(0m, cursoAtualizado.Preco);
        Assert.NotNull(cursoAtualizado.PublicadoParaVendaEm);
        Assert.True(cursoAtualizado.DisponivelParaNovosAlunos);
    }

    [Fact]
    public async Task DefinirPacoteAsync_ConvertidoDuasVezes_MantemPrimeiraOrigem()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);

        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { ModeloDestino = ModeloCurso.Gratuito });
        var cursoAtualizado = await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 19.90m });

        Assert.Equal(ModeloCurso.PagoPacote, cursoAtualizado.ModeloCurso);
        Assert.Equal(ModeloCurso.Acompanhado, cursoAtualizado.ModeloCursoOriginal);
    }

    [Fact]
    public async Task DefinirPacoteAsync_AcompanhadoNaoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m }));
    }

    [Fact]
    public async Task DefinirPacoteAsync_PagoParaGratuito_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { ModeloDestino = ModeloCurso.Gratuito }));
    }

    [Fact]
    public async Task DefinirPacoteAsync_DestinoAcompanhado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Gratuito);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { ModeloDestino = ModeloCurso.Acompanhado }));
    }

    [Fact]
    public async Task DefinirPacoteAsync_ComDissertativaPublicada_BloqueiaConversao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);
        CriarAvaliacaoComQuestao(context, curso.Id, TipoQuestao.Dissertativa);

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m }));

        Assert.Contains("dissertativa", erro.Message);
        var cursoNoBanco = await context.Cursos.FindAsync(curso.Id);
        Assert.Equal(ModeloCurso.Acompanhado, cursoNoBanco!.ModeloCurso);
        Assert.Null(cursoNoBanco.ModeloCursoOriginal);
    }

    [Fact]
    public async Task DefinirPacoteAsync_SoObjetivasOuDissertativaEmRascunho_Converte()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = await CriarCursoEncerradoAsync(context, service, ModeloCurso.Acompanhado);
        CriarAvaliacaoComQuestao(context, curso.Id, TipoQuestao.MultiplaEscolha);
        CriarAvaliacaoComQuestao(context, curso.Id, TipoQuestao.Dissertativa, publicada: false);

        var cursoAtualizado = await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });

        Assert.Equal(ModeloCurso.PagoPacote, cursoAtualizado.ModeloCurso);
    }

    [Fact]
    public async Task DefinirPacoteAsync_PacoteJaExistente_EditaPrecoEDescricao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);

        var cursoAtualizado = await service.DefinirPacoteAsync(
            curso.Id, new AtualizarPacoteCursoDto { Preco = 49.90m, Descricao = "Novo preco" });

        Assert.Equal(49.90m, cursoAtualizado.Preco);
        Assert.Equal("Novo preco", cursoAtualizado.Descricao);
    }

    [Fact]
    public async Task DefinirPacoteAsync_PrecoZero_LancaArgumentException()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 0 }));
    }

    // ---------- PublicarParaVendaAsync / DespublicarDaVendaAsync ----------

    // Pacote 7 da auditoria de 26/11: o Pago criado direto so publica depois
    // que o professor conclui (o conteudo chega completo ao aluno).
    [Fact]
    public async Task PublicarParaVendaAsync_PacoteCriadoDiretoSemConclusao_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.PublicarParaVendaAsync(curso.Id));
    }

    [Fact]
    public async Task PublicarParaVendaAsync_PacoteCriadoDiretoConcluido_PublicaSemExigirEncerramento()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();

        await service.PublicarParaVendaAsync(curso.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.PublicadoParaVendaEm);
    }

    [Fact]
    public async Task PublicarParaVendaAsync_SemConteudoPublicado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => service.PublicarParaVendaAsync(curso.Id));
        Assert.Contains("conteúdo", erro.Message);
    }

    // Decisoes D3/D11: o Gratuito publica depois do coordenador encerrar,
    // vira "No catalogo" e passa a aceitar matricula.
    [Fact]
    public async Task PublicarParaVendaAsync_GratuitoEncerrado_PublicaNoCatalogo()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        CriarConteudoPublicado(context, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await service.PublicarParaVendaAsync(curso.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Equal(SituacaoCurso.NoCatalogo, cursoAtualizado.Situacao);
        Assert.True(cursoAtualizado.DisponivelParaNovosAlunos);
        await service.GarantirCursoAbertoParaMatriculaAsync(curso.Id);
    }

    [Fact]
    public async Task PublicarParaVendaAsync_GratuitoNaoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);
        CriarConteudoPublicado(context, curso.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.PublicarParaVendaAsync(curso.Id));
    }

    [Fact]
    public async Task PublicarParaVendaAsync_Acompanhado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado);
        CriarConteudoPublicado(context, curso.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.PublicarParaVendaAsync(curso.Id));
    }

    [Fact]
    public async Task GarantirCursoAbertoParaMatriculaAsync_GratuitoNaoPublicado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => service.GarantirCursoAbertoParaMatriculaAsync(curso.Id));
        Assert.Contains("não está disponível", erro.Message);
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_CursoPublicado_TravaComMensagemDePublicado()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);
        curso.PublicarParaVenda();
        context.SaveChanges();

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => service.GarantirCursoAbertoParaEdicaoAsync(curso.Id));
        Assert.Contains("publicado", erro.Message);
    }

    [Fact]
    public async Task EncerrarCursoAsync_Pago_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote, coordenador.Id);
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();

        await Assert.ThrowsAsync<InvalidOperationException>(() => service.EncerrarCursoAsync(curso.Id, coordenador.Id));
    }

    [Fact]
    public async Task PublicarParaVendaAsync_PacoteVindoDoFluxoNaoEncerrado_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.PublicarParaVendaAsync(curso.Id));
    }

    [Fact]
    public async Task PublicarParaVendaAsync_PacoteVindoDoFluxoEncerrado_Publica()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);

        await service.PublicarParaVendaAsync(curso.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoAtualizado.PublicadoParaVendaEm);
    }

    [Fact]
    public async Task PublicarParaVendaAsync_ModeloNaoPagoPacote_LancaInvalidOperation()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => service.PublicarParaVendaAsync(curso.Id));
    }

    [Fact]
    public async Task DespublicarDaVendaAsync_LimpaOCampoEMarcaRetiradoDaVenda()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        curso.ConcluirPeloProfessor(1);
        context.SaveChanges();
        await service.PublicarParaVendaAsync(curso.Id);

        await service.DespublicarDaVendaAsync(curso.Id);

        var cursoAtualizado = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.Null(cursoAtualizado.PublicadoParaVendaEm);
        Assert.NotNull(cursoAtualizado.RetiradoDaVendaEm);
        Assert.Equal(SituacaoCurso.ForaDeVenda, cursoAtualizado.Situacao);
    }

    // ---------- Ciclo completo: Gratuito -> pacote travado -> reabrir so fora da venda ----------

    [Fact]
    public async Task CicloCompleto_PacoteTravado_TiraDaVendaReabreEditaConcluiEPublicaDeNovo()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var moduloService = new ModuloService(new ModuloRepository(context), new GenericRepository<Curso>(context), service, new ProgressoAlunoService(context, new AcessoAcademicoService(context)), context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);
        await service.DefinirPacoteAsync(curso.Id, new AtualizarPacoteCursoDto { Preco = 29.90m });
        CriarConteudoPublicado(context, curso.Id);
        await service.PublicarParaVendaAsync(curso.Id);

        // Travado: nem o Coordenador reabre nem o Professor edita enquanto a
        // venda estiver ativa.
        await Assert.ThrowsAsync<InvalidOperationException>(() => service.ReabrirCursoAsync(curso.Id, coordenador.Id));
        await Assert.ThrowsAsync<InvalidOperationException>(
            () => moduloService.CriarModuloAsync(new Modulo { Titulo = "Modulo Novo", CursoId = curso.Id }));

        // Admin tira da venda -> Coordenador reabre (desfaz a conclusao) -> Professor edita.
        await service.DespublicarDaVendaAsync(curso.Id);
        await service.ReabrirCursoAsync(curso.Id, coordenador.Id);
        var moduloNovo = await moduloService.CriarModuloAsync(new Modulo { Titulo = "Modulo Novo", CursoId = curso.Id });
        Assert.NotEqual(0, moduloNovo.Id);

        // Pacote 7 (D11): o Pago nao volta ao coordenador - o professor
        // conclui de novo e o Admin publica.
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        await service.PublicarParaVendaAsync(curso.Id);

        var cursoFinal = await service.ObterCursoPorIdAsync(curso.Id);
        Assert.NotNull(cursoFinal.PublicadoParaVendaEm);
        Assert.Equal(SituacaoCurso.AVenda, cursoFinal.Situacao);
    }

    [Fact]
    public async Task ListarProfessoresVinculadosAsync_RetornaApenasProfessoresDoCurso()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var cursoAlvo = CriarCurso(context, ModeloCurso.PagoPacote);
        var outroCurso = CriarCurso(context, ModeloCurso.PagoPacote);
        var professorVinculado = CriarProfessor(context);
        var professorDeOutroCurso = CriarProfessor(context);
        VincularProfessorCurso(context, professorVinculado.Id, cursoAlvo.Id);
        VincularProfessorCurso(context, professorDeOutroCurso.Id, outroCurso.Id);

        var professores = await service.ListarProfessoresVinculadosAsync(cursoAlvo.Id);

        var professor = Assert.Single(professores);
        Assert.Equal(professorVinculado.Id, professor.Id);
    }

    [Fact]
    public async Task ListarProfessoresVinculadosAsync_CursoInexistente_LancaKeyNotFound()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);

        await Assert.ThrowsAsync<KeyNotFoundException>(
            () => service.ListarProfessoresVinculadosAsync(999));
    }

    // ---- Item 1 da auditoria de 28/11: avaliacao do coordenador (FeedbackCurso) ----

    private static FeedbackCursoService CriarFeedbackService(PlataformaContext context) => new(
        context,
        new NotificacaoService(context, NullLogger<NotificacaoService>.Instance));

    private static async Task<(Curso Curso, Coordenador Coordenador, Professor Professor)> CriarCursoConcluidoAsync(
        PlataformaContext context, CursoService service, ModeloCurso modelo = ModeloCurso.Acompanhado)
    {
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, modelo, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        return (curso, coordenador, professor);
    }

    [Theory]
    [InlineData(ModeloCurso.Acompanhado)]
    [InlineData(ModeloCurso.Gratuito)]
    public async Task EncerrarCursoAsync_ComAvaliacao_GravaENotificaProfessor(ModeloCurso modelo)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service, modelo);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto
        {
            Nota = 8.5m,
            PontosPositivos = "  Materiais claros.  ",
            PontosMelhoria = "Mais exercicios.",
            Observacoes = null
        });

        var feedback = Assert.Single(context.FeedbacksCurso.Where(f => f.CursoId == curso.Id));
        Assert.Equal(8.5m, feedback.Nota);
        Assert.Equal("Materiais claros.", feedback.PontosPositivos);
        Assert.Equal(MomentoFeedbackCurso.Encerramento, feedback.Momento);
        Assert.Equal(coordenador.Id, feedback.AutorId);
        Assert.Null(feedback.MotivoDevolucao);

        var aviso = Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == professor.Id && n.Tipo == TipoNotificacao.FeedbackCoordenador));
        Assert.Equal($"/app/conteudos/{curso.Id}", aviso.Link);
        Assert.NotNull(context.Cursos.AsNoTracking().Single(c => c.Id == curso.Id).EncerradoEm);
    }

    [Fact]
    public async Task EncerrarCursoAsync_SemAvaliacao_NaoGravaNemAvisaProfessor()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto { PontosPositivos = "   " });

        Assert.Empty(context.FeedbacksCurso);
        Assert.DoesNotContain(context.Notificacoes, n => n.UsuarioId == professor.Id && n.Tipo == TipoNotificacao.FeedbackCoordenador);
    }

    [Theory]
    [InlineData(null, "Bom curso.")]
    [InlineData(10.5, null)]
    [InlineData(-1.0, null)]
    public async Task EncerrarCursoAsync_AvaliacaoInvalida_NaoEncerra(double? nota, string? positivos)
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, _) = await CriarCursoConcluidoAsync(context, service);

        await Assert.ThrowsAsync<ArgumentException>(() => service.EncerrarCursoAsync(
            curso.Id,
            coordenador.Id,
            new AvaliacaoCursoCoordenadorDto { Nota = nota.HasValue ? (decimal)nota.Value : null, PontosPositivos = positivos }));

        Assert.Null(context.Cursos.AsNoTracking().Single(c => c.Id == curso.Id).EncerradoEm);
        Assert.Empty(context.FeedbacksCurso);
    }

    [Fact]
    public async Task EncerrarCursoAsync_ComAvaliacao_AcompanhadoEmiteCertificadosIgual()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var coordenador = CriarCoordenador(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.Acompanhado, coordenador.Id);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        var aluno = CriarAluno(context);
        var turma = CriarTurma(context, curso.Id);
        var matricula = CriarMatriculaAprovada(context, aluno, curso, turma);
        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);

        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto { Nota = 6m, Observacoes = "Ok." });

        Assert.NotNull(context.Matriculas.AsNoTracking().Single(m => m.Id == matricula.Id).CertificadoEmitidoEm);
        Assert.Single(context.FeedbacksCurso);
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_ComMotivoLongoEAvaliacao_GravaTudoENotificacaoCabe()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service, ModeloCurso.Gratuito);
        var motivoLongo = new string('a', 1500);

        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, motivoLongo, new AvaliacaoCursoCoordenadorDto
        {
            Nota = 5m,
            PontosMelhoria = "Revisar o modulo 3."
        });

        var feedback = Assert.Single(context.FeedbacksCurso);
        Assert.Equal(motivoLongo, feedback.MotivoDevolucao);
        Assert.Equal(5m, feedback.Nota);

        // Antes: motivo > ~450 caracteres estourava Notificacao.Mensagem (500)
        // e o professor ficava sem aviso.
        var aviso = Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == professor.Id && n.Tipo == TipoNotificacao.CursoDevolvidoAoProfessor));
        Assert.Contains("o motivo e a avaliação do coordenador", aviso.Mensagem);
        Assert.True(aviso.Mensagem.Length <= 500);
    }

    [Fact]
    public async Task DevolverAoProfessorAsync_MotivoAcimaDe2000_Recusa()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, _) = await CriarCursoConcluidoAsync(context, service, ModeloCurso.Gratuito);

        await Assert.ThrowsAsync<ArgumentException>(
            () => service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, new string('a', 2001)));

        Assert.NotNull(context.Cursos.AsNoTracking().Single(c => c.Id == curso.Id).ConcluidoPeloProfessorEm);
    }

    [Fact]
    public async Task FeedbackCurso_ProfessorDoCursoEAdminLeem_OutroProfessorEAlunoNao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var feedbackService = CriarFeedbackService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto { Nota = 9m });

        var doProfessor = await feedbackService.ListarAsync(curso.Id, professor.Id, "Professor");
        var item = Assert.Single(doProfessor!);
        Assert.Equal(9m, item.Nota);
        Assert.Equal("Encerramento", item.Momento);
        Assert.False(item.PodeEditar);

        var admin = CriarAdmin(context);
        Assert.Single((await feedbackService.ListarAsync(curso.Id, admin.Id, "Admin"))!);

        var doCoordenador = await feedbackService.ListarAsync(curso.Id, coordenador.Id, "Coordenador");
        Assert.True(Assert.Single(doCoordenador!).PodeEditar);

        var outroProfessor = CriarProfessor(context);
        Assert.Null(await feedbackService.ListarAsync(curso.Id, outroProfessor.Id, "Professor"));
        var outroCoordenador = CriarCoordenador(context);
        Assert.Null(await feedbackService.ListarAsync(curso.Id, outroCoordenador.Id, "Coordenador"));
        var aluno = CriarAluno(context);
        Assert.Null(await feedbackService.ListarAsync(curso.Id, aluno.Id, "Aluno"));
    }

    [Fact]
    public async Task FeedbackCurso_AutorEdita_ProfessorEAvisadoDeNovo_OutroNaoEdita()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var feedbackService = CriarFeedbackService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service, ModeloCurso.Gratuito);
        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, "Ajustar a aula 1.");
        var feedbackId = context.FeedbacksCurso.Single().Id;

        var outroCoordenador = CriarCoordenador(context);
        await Assert.ThrowsAsync<InvalidOperationException>(() => feedbackService.AtualizarAsync(
            curso.Id, feedbackId, outroCoordenador.Id, new AtualizarFeedbackCursoDto { Nota = 3m }));

        var atualizado = await feedbackService.AtualizarAsync(curso.Id, feedbackId, coordenador.Id, new AtualizarFeedbackCursoDto
        {
            Nota = 7m,
            PontosPositivos = "Boa estrutura.",
            MotivoDevolucao = "Ajustar a aula 1 e a 2."
        });

        Assert.Equal(7m, atualizado.Nota);
        Assert.Equal("Ajustar a aula 1 e a 2.", atualizado.MotivoDevolucao);
        Assert.NotNull(atualizado.AtualizadoEm);
        Assert.Single(context.Notificacoes.Where(n => n.UsuarioId == professor.Id && n.Tipo == TipoNotificacao.FeedbackCoordenador));

        // Texto sem nota continua recusado na edicao.
        await Assert.ThrowsAsync<ArgumentException>(() => feedbackService.AtualizarAsync(
            curso.Id, feedbackId, coordenador.Id, new AtualizarFeedbackCursoDto { PontosPositivos = "So texto." }));
    }

    // Item 18 das pendencias (30/11): editar nao apaga o que estava escrito.
    [Fact]
    public async Task FeedbackCurso_Edicao_GuardaVersaoAnterior_ESoQuandoMuda()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var feedbackService = CriarFeedbackService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto
        {
            Nota = 6m,
            PontosPositivos = "Bom começo."
        });
        var feedbackId = context.FeedbacksCurso.Single().Id;

        var primeiraEdicao = await feedbackService.AtualizarAsync(curso.Id, feedbackId, coordenador.Id, new AtualizarFeedbackCursoDto
        {
            Nota = 8m,
            PontosPositivos = "Bom começo, melhorou."
        });

        var versao = Assert.Single(primeiraEdicao.Versoes);
        Assert.Equal(6m, versao.Nota);
        Assert.Equal("Bom começo.", versao.PontosPositivos);
        Assert.Equal(8m, primeiraEdicao.Nota);

        // Salvar de novo sem mudar nada nao cria versao.
        var semMudanca = await feedbackService.AtualizarAsync(curso.Id, feedbackId, coordenador.Id, new AtualizarFeedbackCursoDto
        {
            Nota = 8m,
            PontosPositivos = "Bom começo, melhorou."
        });
        Assert.Single(semMudanca.Versoes);

        await feedbackService.AtualizarAsync(curso.Id, feedbackId, coordenador.Id, new AtualizarFeedbackCursoDto { Nota = 9m });

        // O professor ve todas as versoes, da mais nova para a mais antiga.
        var lista = await feedbackService.ListarAsync(curso.Id, professor.Id, "Professor");
        var feedback = Assert.Single(lista!);
        Assert.Equal(9m, feedback.Nota);
        Assert.Equal(new decimal?[] { 8m, 6m }, feedback.Versoes.Select(v => v.Nota).ToArray());
        Assert.Equal(2, context.FeedbacksCursoVersoes.Count(v => v.FeedbackCursoId == feedbackId));
    }

    [Fact]
    public async Task DevolverPagoAoProfessorComoAdminAsync_GravaMotivoComAutorAdmin()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var admin = CriarAdmin(context);
        var professor = CriarProfessor(context);
        var curso = CriarCurso(context, ModeloCurso.PagoPacote);
        VincularProfessorCurso(context, professor.Id, curso.Id);
        curso.ConcluirPeloProfessor(professor.Id);
        context.SaveChanges();

        await service.DevolverPagoAoProfessorComoAdminAsync(curso.Id, "Corrigir a aula 2.", admin.Id);

        var feedback = Assert.Single(context.FeedbacksCurso);
        Assert.Equal(admin.Id, feedback.AutorId);
        Assert.Equal("Corrigir a aula 2.", feedback.MotivoDevolucao);
        Assert.Null(feedback.Nota);
    }

    // ---- Auditoria de 01/12, item 2: tirar da venda nao reabre o curso ----

    [Fact]
    public void AceitaEdicao_PacoteAntigoPublicadoSemConclusaoTiradoDaVenda_ContinuaTravado()
    {
        // Pago marcado como publicado pela migration de 12/11, sem conclusao.
        var curso = new Curso { Titulo = "Antigo", ModeloCurso = ModeloCurso.PagoPacote, Preco = 29.9m };
        curso.PublicarParaVenda();
        Assert.False(curso.AceitaEdicao());

        curso.DespublicarDaVenda();

        Assert.Equal(SituacaoCurso.ForaDeVenda, curso.Situacao);
        Assert.False(curso.AceitaEdicao());
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_ForaDeVenda_RecusaEDizQuemReabre()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var pago = CriarCurso(context, ModeloCurso.PagoPacote);
        pago.ConcluirPeloProfessor(1);
        pago.PublicarParaVenda();
        pago.DespublicarDaVenda();
        context.SaveChanges();

        var erro = await Assert.ThrowsAsync<InvalidOperationException>(() => service.GarantirCursoAbertoParaEdicaoAsync(pago.Id));

        Assert.Contains("fora de venda", erro.Message);
        Assert.Contains("Admin", erro.Message);
    }

    [Fact]
    public async Task GarantirCursoAbertoParaEdicaoAsync_PagoForaDeVendaDevolvidoPeloAdmin_VoltaAAceitarEdicao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var pago = CriarCurso(context, ModeloCurso.PagoPacote);
        pago.ConcluirPeloProfessor(1);
        pago.PublicarParaVenda();
        pago.DespublicarDaVenda();
        context.SaveChanges();

        await service.DevolverPagoAoProfessorComoAdminAsync(pago.Id, "ajustar a aula 3");

        await service.GarantirCursoAbertoParaEdicaoAsync(pago.Id);
    }

    // ---- Auditoria de 01/12, itens 4 e 6: nota do coordenador e aviso de devolvido/reaberto ----

    [Fact]
    public async Task DevolverAoProfessorAsync_SemMotivoNemNota_AindaGravaORegistroDaDevolucao()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, _) = await CriarCursoConcluidoAsync(context, service);

        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, motivo: null);

        var registro = Assert.Single(context.FeedbacksCurso);
        Assert.Equal(MomentoFeedbackCurso.Devolucao, registro.Momento);
        Assert.Null(registro.MotivoDevolucao);
    }

    [Fact]
    public async Task ReabrirCursoAsync_ComMotivo_GravaReaberturaNoHistorico()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, _) = await CriarCursoConcluidoAsync(context, service);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id, "  Faltou a aula 4.  ");

        var registro = Assert.Single(context.FeedbacksCurso.Where(f => f.Momento == MomentoFeedbackCurso.Reabertura));
        Assert.Equal("Faltou a aula 4.", registro.MotivoDevolucao);
        Assert.Equal(coordenador.Id, registro.AutorId);
    }

    [Fact]
    public async Task ListarSituacaoParaProfessorAsync_MostraNotaDoEncerramentoEAvisoAteConcluirDeNovo()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service);
        await service.EncerrarCursoAsync(curso.Id, coordenador.Id, new AvaliacaoCursoCoordenadorDto { Nota = 7.5m });
        var feedbackService = CriarFeedbackService(context);

        var encerrado = Assert.Single(await feedbackService.ListarSituacaoParaProfessorAsync(professor.Id));
        Assert.Equal(7.5m, encerrado.NotaEncerramento);
        Assert.Null(encerrado.Aviso);

        await service.ReabrirCursoAsync(curso.Id, coordenador.Id, "Ajustar a prova.");
        var reaberto = Assert.Single(await feedbackService.ListarSituacaoParaProfessorAsync(professor.Id));
        Assert.Equal("Reabertura", reaberto.Aviso);
        Assert.Equal("Ajustar a prova.", reaberto.AvisoMotivo);
        Assert.Equal(7.5m, reaberto.NotaEncerramento);

        await service.ConcluirCursoComoProfessorAsync(curso.Id, professor.Id);
        var concluido = Assert.Single(await feedbackService.ListarSituacaoParaProfessorAsync(professor.Id));
        Assert.Null(concluido.Aviso);
    }

    [Fact]
    public async Task ListarSituacaoParaProfessorAsync_NotaDeDevolucaoNaoContaComoNotaDoEncerramento()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var (curso, coordenador, professor) = await CriarCursoConcluidoAsync(context, service);

        await service.DevolverAoProfessorAsync(curso.Id, coordenador.Id, "Refazer o modulo 2.", new AvaliacaoCursoCoordenadorDto { Nota = 4m });

        var situacao = Assert.Single(await CriarFeedbackService(context).ListarSituacaoParaProfessorAsync(professor.Id));
        Assert.Null(situacao.NotaEncerramento);
        Assert.Equal("Devolucao", situacao.Aviso);
        Assert.Equal("Coordenador", situacao.AvisoPerfilAutor);
    }

    // ---- Home publica: destaque do curso pelo Admin ----

    [Fact]
    public async Task DefinirDestaqueAsync_MarcaComDataEDesmarcaLimpando()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);

        var marcado = await service.DefinirDestaqueAsync(curso.Id, true);
        Assert.True(marcado.EmDestaque);
        Assert.NotNull(marcado.DestaqueEm);

        var desmarcado = await service.DefinirDestaqueAsync(curso.Id, false);
        Assert.False(desmarcado.EmDestaque);
        Assert.Null(desmarcado.DestaqueEm);
    }

    [Fact]
    public async Task DefinirDestaqueAsync_CursoInexistente_LancaKeyNotFound()
    {
        var context = TestContextFactory.Criar();
        await Assert.ThrowsAsync<KeyNotFoundException>(() => CriarService(context).DefinirDestaqueAsync(999, true));
    }

    [Fact]
    public async Task AtualizarCursoAsync_NaoMexeNoDestaque()
    {
        var context = TestContextFactory.Criar();
        var service = CriarService(context);
        var curso = CriarCurso(context, ModeloCurso.Gratuito);
        await service.DefinirDestaqueAsync(curso.Id, true);

        var atualizado = await service.AtualizarCursoAsync(curso.Id, new AtualizarCursoDto
        {
            Titulo = "Novo titulo",
            Preco = 0,
            ModeloCurso = ModeloCurso.Gratuito
        });

        Assert.True(atualizado.EmDestaque);
        Assert.NotNull(atualizado.DestaqueEm);
    }
}
