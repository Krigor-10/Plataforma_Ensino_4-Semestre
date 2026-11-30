using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using PlataformaEnsino.API.Common;
using PlataformaEnsino.API.Data;
using PlataformaEnsino.API.DTOs;
using PlataformaEnsino.API.Interfaces;
using PlataformaEnsino.API.Models;

namespace PlataformaEnsino.API.Services;

public class ChatbotService : IChatbotService
{
    private const int LimiteMensagensPorDia = 100;
    private const int LimiteCaracteresPergunta = 1000;
    private const int MensagensDeHistoricoParaContexto = 10;

    // Assistente do visitante (sem login; decisoes de 30/11). O limite por
    // hora (10/IP) fica na policy "chatbot-visitante" (Program.cs); o diario
    // por IP fica em memoria (o IP nao vai para o banco) e o teto diario de
    // todos os visitantes juntos e contado em UsosChatbotVisitante.
    public const int LimiteCaracteresPerguntaVisitante = 500;
    public const int LimitePerguntasPorDiaVisitante = 30;
    public const int LimiteRespostasPorDiaTodosVisitantes = 300;
    private const int MensagensDeHistoricoVisitante = 6;
    private const int LimiteCaracteresHistoricoVisitante = 1000;

    private readonly PlataformaContext _context;
    private readonly IChatbotIAService _chatbotIAService;
    private readonly INotificacaoService _notificacaoService;
    private readonly IConfiguration _configuration;
    private readonly IMemoryCache _cache;

    public ChatbotService(
        PlataformaContext context,
        IChatbotIAService chatbotIAService,
        INotificacaoService notificacaoService,
        IConfiguration configuration,
        IMemoryCache? cache = null)
    {
        _context = context;
        _chatbotIAService = chatbotIAService;
        _notificacaoService = notificacaoService;
        _configuration = configuration;
        _cache = cache ?? new MemoryCache(new MemoryCacheOptions());
    }

    public async Task<bool> AssistenteVisitanteDisponivelAsync()
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        return configuracao.Ativo
            && configuracao.AtivoNaPaginaInicial
            && await ObterGastoDoMesAsync(CancellationToken.None) < configuracao.TetoMensalUsd;
    }

    public async Task<ResultadoEnvioMensagemVisitante> EnviarMensagemVisitanteAsync(
        string identificadorVisitante,
        EnviarMensagemVisitanteDto dto,
        Func<string, CancellationToken, Task> aoReceberTrechoDeTexto,
        CancellationToken cancellationToken)
    {
        var texto = dto.Texto?.Trim() ?? string.Empty;
        if (texto.Length == 0)
        {
            throw new ArgumentException("A pergunta não pode ser vazia.");
        }

        if (texto.Length > LimiteCaracteresPerguntaVisitante)
        {
            throw new ArgumentException($"A pergunta é muito longa (máximo de {LimiteCaracteresPerguntaVisitante} caracteres).");
        }

        var configuracao = await ObterOuCriarConfiguracaoAsync();
        if (!configuracao.Ativo || !configuracao.AtivoNaPaginaInicial)
        {
            throw new ChatbotIndisponivelException("desligado", "O Assistente CodeRyse está indisponível no momento.");
        }

        if (await ObterGastoDoMesAsync(cancellationToken) >= configuracao.TetoMensalUsd)
        {
            throw new ChatbotIndisponivelException("teto_atingido", "O Assistente CodeRyse está indisponível no momento.");
        }

        var desde = DateTime.UtcNow.AddHours(-24);
        var respostasHoje = await _context.UsosChatbotVisitante.CountAsync(uso => uso.CriadoEm >= desde, cancellationToken);
        if (respostasHoje >= LimiteRespostasPorDiaTodosVisitantes)
        {
            throw new ChatbotIndisponivelException("limite_geral", "O Assistente CodeRyse está muito procurado hoje. Tente novamente amanhã.");
        }

        RegistrarPerguntaDoVisitanteHoje(identificadorVisitante);

        // Historico vem do navegador: so papeis conhecidos, as ultimas 6 e
        // cada texto cortado - nada do cliente vira instrucao de sistema.
        var historico = (dto.Historico ?? new List<MensagemHistoricoVisitanteDto>())
            .Where(mensagem => (mensagem.Papel == "user" || mensagem.Papel == "assistant") && !string.IsNullOrWhiteSpace(mensagem.Texto))
            .TakeLast(MensagensDeHistoricoVisitante)
            .Select(mensagem => (
                Papel: mensagem.Papel,
                Texto: mensagem.Texto.Length > LimiteCaracteresHistoricoVisitante
                    ? mensagem.Texto[..LimiteCaracteresHistoricoVisitante]
                    : mensagem.Texto))
            .ToList();

        var resultado = await _chatbotIAService.ObterRespostaVisitanteAsync(historico, texto, aoReceberTrechoDeTexto, cancellationToken);

        var custoUsd = CustoChatbotCalculator.CalcularUsd(
            _configuration, resultado.TokensEntrada, resultado.TokensSaida, resultado.TokensCacheEscrita, resultado.TokensCacheLeitura);

        _context.UsosChatbotVisitante.Add(UsoChatbotVisitante.Registrar(
            resultado.TokensEntrada,
            resultado.TokensSaida,
            resultado.TokensCacheLeitura,
            resultado.TokensCacheEscrita,
            custoUsd,
            resultado.SemResposta));
        await _context.SaveChangesAsync(cancellationToken);

        await VerificarTetoDeGastoAsync(cancellationToken);

        return new ResultadoEnvioMensagemVisitante(resultado.Texto, resultado.Acoes, resultado.SemResposta);
    }

    // 30 perguntas por dia por visitante (IP), so em memoria: o IP nao fica
    // gravado em lugar nenhum. Conta antes de chamar a IA - pergunta que
    // falhar no meio ainda conta, para nao virar brecha de abuso.
    private void RegistrarPerguntaDoVisitanteHoje(string identificadorVisitante)
    {
        var chave = $"chatbot-visitante:{DateTime.UtcNow:yyyyMMdd}:{identificadorVisitante}";
        var contador = _cache.GetOrCreate(chave, entrada =>
        {
            entrada.AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(25);
            return new ContadorVisitante();
        })!;

        if (Interlocked.Increment(ref contador.Valor) > LimitePerguntasPorDiaVisitante)
        {
            throw new ChatbotIndisponivelException("limite_diario", "Você atingiu o limite de perguntas por hoje. Tente novamente amanhã.");
        }
    }

    private sealed class ContadorVisitante
    {
        public int Valor;
    }

    // Teto mensal unico (decisao de 30/11): alunos + visitantes no mesmo mes.
    private async Task<decimal> ObterGastoDoMesAsync(CancellationToken cancellationToken)
    {
        var inicioDoMes = ObterInicioDoMesAtual();
        var gastoAlunos = await _context.MensagensChatbot
            .Where(mensagem => mensagem.CriadoEm >= inicioDoMes)
            .SumAsync(mensagem => mensagem.CustoUsd, cancellationToken);
        var gastoVisitantes = await _context.UsosChatbotVisitante
            .Where(uso => uso.CriadoEm >= inicioDoMes)
            .SumAsync(uso => uso.CustoUsd, cancellationToken);
        return gastoAlunos + gastoVisitantes;
    }

    public async Task<ConversaChatbotResponseDto?> ObterConversaAtualAsync(int alunoId)
    {
        var conversa = await _context.ConversasChatbot
            .AsNoTracking()
            .Include(c => c.Mensagens)
            .Where(c => c.AlunoId == alunoId)
            .OrderByDescending(c => c.AtualizadaEm)
            .FirstOrDefaultAsync();

        if (conversa is null)
        {
            return null;
        }

        return new ConversaChatbotResponseDto
        {
            Id = conversa.Id,
            Mensagens = conversa.Mensagens
                .OrderBy(mensagem => mensagem.CriadoEm)
                .Select(MapearMensagem)
                .ToList()
        };
    }

    public async Task<ResultadoEnvioMensagemChatbot> EnviarMensagemAsync(
        int alunoId,
        EnviarMensagemChatbotDto dto,
        Func<string, CancellationToken, Task> aoReceberTrechoDeTexto,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(dto.Texto))
        {
            throw new ArgumentException("A pergunta não pode ser vazia.");
        }

        if (dto.Texto.Length > LimiteCaracteresPergunta)
        {
            throw new ArgumentException($"A pergunta e muito longa (máximo de {LimiteCaracteresPergunta} caracteres).");
        }

        await VerificarDisponibilidadeAsync(cancellationToken);
        await VerificarLimiteDiarioAsync(alunoId, cancellationToken);

        var conversa = await ObterOuCriarConversaAsync(alunoId, dto.ConversaId, cancellationToken);

        // Historico ANTES da pergunta atual - ultimas 10, na ordem cronologica
        // (o chat nao lembra de conversas anteriores, so desta).
        var historicoEntidades = await _context.MensagensChatbot
            .AsNoTracking()
            .Where(mensagem => mensagem.ConversaId == conversa.Id)
            .OrderByDescending(mensagem => mensagem.CriadoEm)
            .Take(MensagensDeHistoricoParaContexto)
            .ToListAsync(cancellationToken);
        historicoEntidades.Reverse();

        var historico = historicoEntidades
            .Select(mensagem => (
                Papel: mensagem.Papel == PapelMensagemChatbot.Usuario ? "user" : "assistant",
                mensagem.Texto))
            .ToList();

        var mensagemDoUsuario = MensagemChatbot.CriarDoUsuario(conversa.Id, dto.Texto);
        _context.MensagensChatbot.Add(mensagemDoUsuario);
        conversa.RegistrarAtividade();
        await _context.SaveChangesAsync(cancellationToken);

        var resultado = await _chatbotIAService.ObterRespostaAsync(
            alunoId, historico, dto.Texto, dto.Contexto, aoReceberTrechoDeTexto, cancellationToken);

        var custoUsd = CustoChatbotCalculator.CalcularUsd(
            _configuration, resultado.TokensEntrada, resultado.TokensSaida, resultado.TokensCacheEscrita, resultado.TokensCacheLeitura);

        var mensagemDoAssistente = MensagemChatbot.CriarDoAssistente(
            conversa.Id,
            resultado.Texto,
            resultado.Acoes.Count > 0 ? JsonSerializer.Serialize(resultado.Acoes) : null,
            resultado.FerramentasUsadas.Count > 0 ? JsonSerializer.Serialize(resultado.FerramentasUsadas) : null,
            resultado.SemResposta,
            resultado.TokensEntrada,
            resultado.TokensSaida,
            resultado.TokensCacheLeitura,
            resultado.TokensCacheEscrita,
            custoUsd);

        _context.MensagensChatbot.Add(mensagemDoAssistente);
        conversa.RegistrarAtividade();
        await _context.SaveChangesAsync(cancellationToken);

        await VerificarTetoDeGastoAsync(cancellationToken);

        return new ResultadoEnvioMensagemChatbot(conversa.Id, mensagemDoAssistente.Id, resultado.Texto, resultado.Acoes, resultado.SemResposta);
    }

    public async Task RegistrarFeedbackAsync(int alunoId, int mensagemId, bool util)
    {
        var mensagem = await _context.MensagensChatbot
            .Include(mensagem => mensagem.Conversa)
            .FirstOrDefaultAsync(mensagem => mensagem.Id == mensagemId)
            ?? throw new KeyNotFoundException("Mensagem não encontrada.");

        if (mensagem.Conversa?.AlunoId != alunoId)
        {
            // Mesma mensagem de 404 de "nao encontrada" de proposito - nao revela
            // pra quem pediu que a mensagem existe e e de outro aluno.
            throw new KeyNotFoundException("Mensagem não encontrada.");
        }

        mensagem.RegistrarFeedback(util);
        await _context.SaveChangesAsync();
    }

    public async Task<ConfiguracaoChatbotResponseDto> ObterConfiguracaoAsync()
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        return new ConfiguracaoChatbotResponseDto
        {
            Ativo = configuracao.Ativo,
            TetoMensalUsd = configuracao.TetoMensalUsd,
            AtivoNaPaginaInicial = configuracao.AtivoNaPaginaInicial
        };
    }

    public async Task AtualizarConfiguracaoAsync(AtualizarConfiguracaoChatbotDto dto)
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        configuracao.Atualizar(dto.Ativo, dto.TetoMensalUsd, dto.AtivoNaPaginaInicial);
        await _context.SaveChangesAsync();
    }

    public async Task<UsoChatbotResponseDto> ObterUsoDoMesAsync()
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        var inicioDoMes = ObterInicioDoMesAtual();

        var gastoMes = await ObterGastoDoMesAsync(CancellationToken.None);

        var quantidadePerguntas = await _context.MensagensChatbot
            .Where(mensagem => mensagem.Papel == PapelMensagemChatbot.Usuario && mensagem.CriadoEm >= inicioDoMes)
            .CountAsync();
        quantidadePerguntas += await _context.UsosChatbotVisitante
            .Where(uso => uso.CriadoEm >= inicioDoMes)
            .CountAsync();

        return new UsoChatbotResponseDto
        {
            GastoMesUsd = gastoMes,
            TetoMensalUsd = configuracao.TetoMensalUsd,
            QuantidadePerguntasMes = quantidadePerguntas
        };
    }

    private async Task<ConversaChatbot> ObterOuCriarConversaAsync(int alunoId, int? conversaIdDesejada, CancellationToken cancellationToken)
    {
        if (conversaIdDesejada.HasValue)
        {
            var conversaExistente = await _context.ConversasChatbot
                .FirstOrDefaultAsync(conversa => conversa.Id == conversaIdDesejada.Value && conversa.AlunoId == alunoId, cancellationToken);

            if (conversaExistente is not null)
            {
                return conversaExistente;
            }
        }

        var novaConversa = ConversaChatbot.Criar(alunoId);
        _context.ConversasChatbot.Add(novaConversa);
        await _context.SaveChangesAsync(cancellationToken);
        return novaConversa;
    }

    private async Task<ConfiguracaoChatbot> ObterOuCriarConfiguracaoAsync()
    {
        var configuracao = await _context.ConfiguracoesChatbot.FirstOrDefaultAsync();
        if (configuracao is not null)
        {
            return configuracao;
        }

        configuracao = ConfiguracaoChatbot.CriarPadrao();
        _context.ConfiguracoesChatbot.Add(configuracao);
        await _context.SaveChangesAsync();
        return configuracao;
    }

    private async Task VerificarDisponibilidadeAsync(CancellationToken cancellationToken)
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        if (!configuracao.Ativo)
        {
            throw new ChatbotIndisponivelException(
                "desligado",
                "O Assistente CodeRyse esta temporariamente desligado. Tente novamente mais tarde ou abra um chamado com o suporte.");
        }

        var gastoDoMes = await ObterGastoDoMesAsync(cancellationToken);

        if (gastoDoMes >= configuracao.TetoMensalUsd)
        {
            throw new ChatbotIndisponivelException(
                "teto_atingido",
                "O Assistente CodeRyse atingiu o limite de uso deste mes. Tente novamente mais tarde ou abra um chamado com o suporte.");
        }
    }

    // Limite de 30/hora fica na policy de rate limit "chatbot" (Program.cs);
    // o diario (100/dia) nao tem um RateLimiter pronto pra "janela deslizante
    // de 24h contada por aluno" - checagem simples direto no banco.
    private async Task VerificarLimiteDiarioAsync(int alunoId, CancellationToken cancellationToken)
    {
        var desde = DateTime.UtcNow.AddHours(-24);
        var quantidadeHoje = await _context.MensagensChatbot
            .Where(mensagem => mensagem.Papel == PapelMensagemChatbot.Usuario
                && mensagem.Conversa!.AlunoId == alunoId
                && mensagem.CriadoEm >= desde)
            .CountAsync(cancellationToken);

        if (quantidadeHoje >= LimiteMensagensPorDia)
        {
            throw new ChatbotIndisponivelException("limite_diario", "Você atingiu o limite de perguntas por hoje. Tente novamente mais tarde.");
        }
    }

    private async Task VerificarTetoDeGastoAsync(CancellationToken cancellationToken)
    {
        var configuracao = await ObterOuCriarConfiguracaoAsync();
        if (!configuracao.Ativo)
        {
            return;
        }

        var gastoDoMes = await ObterGastoDoMesAsync(cancellationToken);

        if (gastoDoMes < configuracao.TetoMensalUsd)
        {
            return;
        }

        var agora = DateTime.UtcNow;
        var jaAvisouEsteMes = configuracao.UltimoAvisoTetoEm is { } ultimoAviso
            && ultimoAviso.Year == agora.Year && ultimoAviso.Month == agora.Month;
        if (jaAvisouEsteMes)
        {
            return;
        }

        configuracao.Atualizar(ativo: false, configuracao.TetoMensalUsd);
        configuracao.RegistrarAvisoTeto(agora);
        await _context.SaveChangesAsync(cancellationToken);

        var idsDosAdmins = await _context.Admins.Select(admin => admin.Id).ToListAsync(cancellationToken);
        if (idsDosAdmins.Count > 0)
        {
            await _notificacaoService.NotificarVariosAsync(
                idsDosAdmins,
                "Assistente CodeRyse atingiu o teto de gasto",
                $"O gasto deste mes com o Assistente CodeRyse atingiu o teto de {configuracao.TetoMensalUsd:F2} USD. O chat foi desligado automaticamente - reative em Configuracoes do Assistente quando quiser.",
                TipoNotificacao.ChatbotTetoAtingido,
                null);
        }
    }

    private static DateTime ObterInicioDoMesAtual()
    {
        var agora = DateTime.UtcNow;
        return new DateTime(agora.Year, agora.Month, 1, 0, 0, 0, DateTimeKind.Utc);
    }

    private static MensagemChatbotResponseDto MapearMensagem(MensagemChatbot mensagem)
    {
        return new MensagemChatbotResponseDto
        {
            Id = mensagem.Id,
            Papel = mensagem.Papel,
            Texto = mensagem.Texto,
            Acoes = string.IsNullOrWhiteSpace(mensagem.AcoesJson)
                ? new List<AcaoChatbotDto>()
                : JsonSerializer.Deserialize<List<AcaoChatbotDto>>(mensagem.AcoesJson) ?? new List<AcaoChatbotDto>(),
            SemResposta = mensagem.SemResposta,
            Util = mensagem.Util,
            CriadoEm = mensagem.CriadoEm
        };
    }
}
