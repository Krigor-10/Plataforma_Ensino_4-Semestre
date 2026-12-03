using Microsoft.EntityFrameworkCore;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

/// <summary>
/// Tentativa extra paga (30/11, docs/historico/tentativa-extra/). Decisoes do usuario:
/// vale em todos os cursos (inclusive Gratuito); preco unico da plataforma,
/// definido pelo Admin; ate 2 por avaliacao, sem espera; ninguem libera de
/// graca. So Prova/Exercicio (quiz e formativo, nao conta pra media). Vale a
/// maior nota, como sempre. Pagamento simulado, igual a compra de curso.
/// </summary>
public class TentativaExtraService : ITentativaExtraService
{
    private readonly PlataformaContext _context;

    public TentativaExtraService(PlataformaContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Reprovada = Prova/Exercicio sem tentativa restante, sem tentativa
    /// esperando correcao e com a melhor nota abaixo de 7,0. Usada tambem pela
    /// lista de avaliacoes do aluno (AvaliacaoService.MapAvaliacaoAluno).
    /// </summary>
    public static bool EstaReprovada(TipoAvaliacao tipo, int tentativasRestantes, decimal? melhorNota, bool temTentativaPendente) =>
        tipo != TipoAvaliacao.Quiz &&
        tentativasRestantes <= 0 &&
        !temTentativaPendente &&
        melhorNota.HasValue &&
        melhorNota.Value < Avaliacao.NotaMinimaAprovacao;

    public static async Task<decimal> ObterPrecoAtualAsync(PlataformaContext context)
    {
        var configuracao = await context.ConfiguracoesComerciais.AsNoTracking().FirstOrDefaultAsync();
        return configuracao?.PrecoTentativaExtra ?? ConfiguracaoComercial.PrecoTentativaExtraPadrao;
    }

    public async Task<PrecoTentativaExtraDto> ObterPrecoAsync() => new()
    {
        Preco = await ObterPrecoAtualAsync(_context),
        MaximoPorAvaliacao = TentativaExtraComprada.MaximoPorAvaliacao
    };

    public async Task<PrecoTentativaExtraDto> AtualizarPrecoAsync(decimal preco)
    {
        var configuracao = await _context.ConfiguracoesComerciais.FirstOrDefaultAsync();
        if (configuracao is null)
        {
            configuracao = ConfiguracaoComercial.CriarPadrao();
            _context.ConfiguracoesComerciais.Add(configuracao);
        }

        configuracao.AtualizarPrecoTentativaExtra(preco);
        await _context.SaveChangesAsync();

        return new PrecoTentativaExtraDto
        {
            Preco = configuracao.PrecoTentativaExtra,
            MaximoPorAvaliacao = TentativaExtraComprada.MaximoPorAvaliacao
        };
    }

    public async Task<TentativaExtraCompradaResponseDto> ComprarAsync(int avaliacaoId, int alunoId)
    {
        var avaliacao = await _context.Avaliacoes
            .AsNoTracking()
            .Where(item => item.Id == avaliacaoId && item.StatusPublicacao == StatusPublicacao.Publicado && item.Questoes.Count > 0)
            .Select(item => new { item.Id, item.CursoId, item.TipoAvaliacao, item.TentativasPermitidas, item.DataFechamento })
            .FirstOrDefaultAsync()
            ?? throw new KeyNotFoundException("Avaliação não encontrada.");

        if (avaliacao.TipoAvaliacao == TipoAvaliacao.Quiz)
        {
            throw new InvalidOperationException("Tentativa extra só existe para prova e exercício.");
        }

        if (avaliacao.DataFechamento.HasValue && avaliacao.DataFechamento.Value < DateTime.UtcNow)
        {
            throw new InvalidOperationException("O período para responder esta avaliação já foi encerrado.");
        }

        var matricula = await _context.Matriculas
            .AsNoTracking()
            .FirstOrDefaultAsync(item => item.AlunoId == alunoId && item.CursoId == avaliacao.CursoId && item.Status == StatusMatricula.Aprovada)
            ?? throw new KeyNotFoundException("Avaliação não encontrada.");

        var pagamentoConfirmado = await _context.Pagamentos
            .AnyAsync(pagamento => pagamento.MatriculaId == matricula.Id && pagamento.Status == StatusPagamento.Pago);
        if (!AcessoAcademicoService.MatriculaTemAcessoLiberado(matricula, pagamentoConfirmado))
        {
            throw new InvalidOperationException("Seu acesso a este curso não está liberado.");
        }

        var tentativas = await _context.TentativasAvaliacao
            .AsNoTracking()
            .Where(item => item.AvaliacaoId == avaliacaoId && item.MatriculaId == matricula.Id)
            .Select(item => new { item.StatusTentativa, item.NotaBruta })
            .ToListAsync();

        var extrasCompradas = await _context.TentativasExtrasCompradas
            .CountAsync(item => item.AvaliacaoId == avaliacaoId && item.MatriculaId == matricula.Id);

        var tentativasRestantes = Math.Max(avaliacao.TentativasPermitidas + extrasCompradas - tentativas.Count, 0);
        var temPendente = tentativas.Any(item => item.StatusTentativa is StatusTentativaAvaliacao.EmAndamento or StatusTentativaAvaliacao.Enviada);
        var melhorNota = tentativas
            .Where(item => item.StatusTentativa == StatusTentativaAvaliacao.Corrigida)
            .Select(item => (decimal?)item.NotaBruta)
            .Max();

        if (tentativasRestantes > 0)
        {
            throw new InvalidOperationException("Você ainda tem tentativas para esta avaliação.");
        }

        if (!EstaReprovada(avaliacao.TipoAvaliacao, tentativasRestantes, melhorNota, temPendente))
        {
            throw new InvalidOperationException("A tentativa extra só pode ser comprada quando a nota fica abaixo de 7,0.");
        }

        var compra = TentativaExtraComprada.Registrar(matricula.Id, avaliacaoId, extrasCompradas + 1, await ObterPrecoAtualAsync(_context));
        _context.TentativasExtrasCompradas.Add(compra);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Indice unico (MatriculaId, AvaliacaoId, Numero): compra repetida
            // por clique duplo ou duas abas ao mesmo tempo.
            throw new InvalidOperationException("Esta tentativa extra já foi comprada.");
        }

        return new TentativaExtraCompradaResponseDto
        {
            Id = compra.Id,
            AvaliacaoId = avaliacaoId,
            Numero = compra.Numero,
            Valor = compra.Valor,
            CompradaEm = compra.CompradaEm,
            TentativasExtrasCompradas = extrasCompradas + 1,
            TentativasRestantes = 1
        };
    }
}
