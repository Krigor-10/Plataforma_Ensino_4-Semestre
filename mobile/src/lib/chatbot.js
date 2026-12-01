import { apiRequest, ApiError } from "./api.js";
import { ROUTES } from "./routes.js";

/* Assistente CodeRyse no app (fase 3 do plano em docs/chatbot/fases/
   FASE-3-mobile-chat-aluno.md). Mesmas rotas do web (frontend/src/lib/
   chatbotApi.js e chamadosApi.js), so que sem streaming: o app pede
   POST /Chatbot/mensagens?stream=false e mostra "digitando" ate a resposta
   inteira chegar (o plano deixa o streaming no mobile para depois). */

export const LIMITE_CARACTERES_PERGUNTA = 1000;
export const LIMITE_CARACTERES_CHAMADO = 1000;
export const PRAZO_REABERTURA_DIAS = 7;

// PapelMensagemChatbot e StatusChamadoSuporte chegam como numero (a API nao
// usa JsonStringEnumConverter) - mesmo padrao do web.
export const PAPEL_USUARIO = 1;
export const PAPEL_ASSISTENTE = 2;
export const STATUS_CHAMADO_RESOLVIDO = 3;
export const ROTULO_STATUS_CHAMADO = { 1: "Aberto", 2: "Respondido", 3: "Resolvido" };

export const CODIGOS_INDISPONIBILIDADE = new Set(["desligado", "teto_atingido", "limite_diario", "limite_hora"]);

const MENSAGEM_ERRO_PADRAO = "Não foi possível falar com o assistente agora.";

export function obterConversaAtual() {
  return apiRequest("/Chatbot/conversas/atual");
}

/**
 * Envia a pergunta e devolve { ok: true, resposta } ou { ok: false, codigo,
 * mensagem } - so relanca o 401 (sessao vencida), que a tela trata saindo da
 * conta. Indisponibilidade (desligado, teto, limites) vem como 503 com
 * `codigo`; o limite por hora do RateLimiter vem como 429 sem corpo.
 */
export async function enviarMensagem({ texto, conversaId = null, contexto = null }) {
  try {
    const resposta = await apiRequest("/Chatbot/mensagens?stream=false", {
      method: "POST",
      body: JSON.stringify({ texto, conversaId, contexto })
    });
    return { ok: true, resposta };
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      throw err;
    }
    if (err instanceof ApiError && err.status === 429) {
      return {
        ok: false,
        codigo: "limite_hora",
        mensagem: "Você atingiu o limite de perguntas por hora. Tente de novo em alguns minutos."
      };
    }
    if (err instanceof ApiError && CODIGOS_INDISPONIBILIDADE.has(err.codigo)) {
      return { ok: false, codigo: err.codigo, mensagem: err.message };
    }
    return { ok: false, codigo: "erro", mensagem: err?.message || MENSAGEM_ERRO_PADRAO };
  }
}

export function enviarFeedback(mensagemId, util) {
  return apiRequest(`/Chatbot/mensagens/${mensagemId}/feedback`, {
    method: "POST",
    body: JSON.stringify({ util })
  });
}

// `assunto` (30/11) decide quem responde: so o de curso vai pro coordenador.
export function abrirChamado({ texto, cursoId = null, conversaId = null, assunto = null }) {
  return apiRequest("/Chamados", { method: "POST", body: JSON.stringify({ texto, cursoId, conversaId, assunto }) });
}

export function listarMeusChamados() {
  return apiRequest("/Chamados/meus");
}

export function responderChamado(chamadoId, texto) {
  return apiRequest(`/Chamados/${chamadoId}/mensagens`, { method: "POST", body: JSON.stringify({ texto }) });
}

export function reabrirChamado(chamadoId) {
  return apiRequest(`/Chamados/${chamadoId}/reabrir`, { method: "POST" });
}

export function dentroDoPrazoDeReabertura(chamado, agora = Date.now()) {
  if (chamado?.status !== STATUS_CHAMADO_RESOLVIDO || !chamado.resolvidoEm) {
    return false;
  }
  const dias = (agora - new Date(chamado.resolvidoEm).getTime()) / (1000 * 60 * 60 * 24);
  return dias <= PRAZO_REABERTURA_DIAS;
}

// As acoes "Ir para..." chegam com as chaves de tela do web (ChatbotAcoesParser.
// RotasPermitidas no backend). No app, a compra/pagamento do aluno fica na aba
// Cursos (cartao "Concluir compra"), por isso "matriculas" cai la tambem.
const ROTA_APP_POR_ACAO = {
  dashboard: ROUTES.INICIO,
  conteudos: ROUTES.CONTEUDOS,
  "cursos-matriculados": ROUTES.CONTEUDOS,
  matriculas: ROUTES.CONTEUDOS,
  avaliacoes: ROUTES.AVALIACOES,
  "meus-cursos": ROUTES.PROGRESSO,
  certificados: ROUTES.CERTIFICADOS
};

/** Aba do app para a acao do assistente, ou null se nao houver tela equivalente. */
export function rotaDoAppParaAcao(rota) {
  return ROTA_APP_POR_ACAO[rota] || null;
}

// Contexto da tela mandado junto com a pergunta - mesmas chaves que o web
// manda (route.section), para o assistente saber onde o aluno esta.
const TELA_POR_ROTA_APP = {
  [ROUTES.INICIO]: "dashboard",
  [ROUTES.CONTEUDOS]: "conteudos",
  [ROUTES.AVALIACOES]: "avaliacoes",
  [ROUTES.PROGRESSO]: "meus-cursos",
  [ROUTES.CERTIFICADOS]: "certificados",
  [ROUTES.CERTIFICADO_DETALHE]: "certificados",
  [ROUTES.CATALOGO]: "matriculas"
};
const TELAS_COM_CURSO_ABERTO = new Set([ROUTES.CONTEUDOS, ROUTES.AVALIACOES, ROUTES.PROGRESSO]);

function obterRotaMaisInterna(estado) {
  let rota = estado?.routes?.[estado.index ?? 0];
  while (rota?.state?.routes) {
    rota = rota.state.routes[rota.state.index ?? 0];
  }
  return rota || null;
}

/**
 * Monta { tela, cursoId, cursoTitulo, plataforma } a partir do estado do
 * navegador do aluno. `plataforma: "app"` faz o assistente usar os nomes das
 * telas do app (abas Cursos, Progresso...) em vez dos do site (ajuste de 27/11).
 */
export function montarContextoTela(estadoNavegacao) {
  const rota = obterRotaMaisInterna(estadoNavegacao);
  const nome = rota?.name;
  const cursoId = TELAS_COM_CURSO_ABERTO.has(nome) && rota?.params?.cursoId ? Number(rota.params.cursoId) : null;
  return { tela: TELA_POR_ROTA_APP[nome] || "dashboard", cursoId, cursoTitulo: null, plataforma: "app" };
}

// Notificacao de chamado chega com Link "/chamados/{id}" (ChamadoSuporteService).
export function extrairChamadoDoLink(link) {
  const encontrado = /^\/chamados\/(\d+)$/.exec(String(link || "").trim());
  return encontrado ? Number(encontrado[1]) : null;
}

/** Divide "**negrito**" do texto do assistente em partes (unico markdown usado). */
export function dividirNegrito(texto) {
  return String(texto || "")
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((parte) =>
      parte.startsWith("**") && parte.endsWith("**") ? { negrito: true, texto: parte.slice(2, -2) } : { negrito: false, texto: parte }
    );
}
