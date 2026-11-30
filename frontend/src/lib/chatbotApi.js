import { apiRequest, API_BASE_URL } from "./api.js";
import { TOKEN_KEY } from "../../../shared/sessionKeys.js";
import { webStorage } from "./webStorage.js";

export async function obterConversaAtualChatbot() {
  return apiRequest("/Chatbot/conversas/atual");
}

export async function enviarFeedbackMensagemChatbot(mensagemId, util) {
  return apiRequest(`/Chatbot/mensagens/${mensagemId}/feedback`, {
    method: "POST",
    body: JSON.stringify({ util })
  });
}

// Cartao "Assistente" (Admin, topo da tela de Chamados).
export async function obterConfiguracaoChatbot() {
  return apiRequest("/Chatbot/configuracao");
}

// `ativoNaPaginaInicial` (assistente do visitante, 30/11) e opcional: sem
// ele, o servidor mantem o valor atual.
export async function atualizarConfiguracaoChatbot({ ativo, tetoMensalUsd, ativoNaPaginaInicial }) {
  return apiRequest("/Chatbot/configuracao", {
    method: "PUT",
    body: JSON.stringify({ ativo, tetoMensalUsd, ativoNaPaginaInicial })
  });
}

// ---------- Assistente do visitante (Home, Entrar e Cadastro, sem login) ----------

export async function obterDisponibilidadeAssistenteVisitante() {
  const resposta = await fetch(`${API_BASE_URL}/Chatbot/publico/disponivel`);
  if (!resposta.ok) {
    return false;
  }
  const dados = await resposta.json();
  return Boolean(dados?.disponivel);
}

/**
 * Pergunta do visitante em streaming (SSE), sem token. O historico vai junto
 * a cada pergunta (o servidor nao guarda conversa de visitante).
 */
export async function enviarMensagemVisitanteStream({ texto, historico }, callbacks = {}, signal) {
  const { onErro } = callbacks;

  let resposta;
  try {
    resposta = await fetch(`${API_BASE_URL}/Chatbot/publico/mensagens`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto, historico: historico ?? [] }),
      signal
    });
  } catch {
    onErro?.({ codigo: "rede", mensagem: "Não foi possível falar com o assistente agora." });
    return;
  }

  if (resposta.status === 429) {
    // Policy "chatbot-visitante" (10/hora por IP) corta antes do SSE.
    onErro?.({ codigo: "limite_hora", mensagem: "Você atingiu o limite de perguntas por hora. Tente de novo mais tarde." });
    return;
  }

  await lerRespostaSse(resposta, callbacks);
}

export async function obterUsoChatbot() {
  return apiRequest("/Chatbot/uso");
}

/**
 * Envia uma pergunta ao Assistente CodeRyse em streaming (SSE). apiRequest
 * normal nao serve aqui porque le a resposta inteira como JSON de uma vez;
 * o chat precisa dos pedacos de texto chegando aos poucos. Mesmo padrao de
 * token manual que baixarArquivo (api.js) ja usa, sem a renovacao automatica
 * do apiRequest - uma pergunta e bem mais rapida que os 20min de validade
 * do token.
 */
export async function enviarMensagemChatbotStream({ texto, conversaId, contexto }, callbacks = {}, signal) {
  const { onTexto, onAcoes, onFim, onErro } = callbacks;
  const token = webStorage.getItem(TOKEN_KEY);

  let resposta;
  try {
    resposta = await fetch(`${API_BASE_URL}/Chatbot/mensagens?stream=true`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ texto, conversaId: conversaId ?? null, contexto: contexto ?? null }),
      signal
    });
  } catch {
    onErro?.({ codigo: "rede", mensagem: "Não foi possível falar com o assistente agora." });
    return;
  }

  if (resposta.status === 429) {
    // O RateLimiter (policy "chatbot", 30/hora por aluno) corta a requisicao
    // ANTES do controller/SSE - nunca chega um evento "erro" nesse caso, so
    // um 429 puro sem corpo.
    onErro?.({ codigo: "limite_hora", mensagem: "Você atingiu o limite de perguntas por hora. Tente de novo em alguns minutos." });
    return;
  }

  await lerRespostaSse(resposta, { onTexto, onAcoes, onFim, onErro });
}

// Leitura dos eventos SSE (texto, acoes, fim, erro), comum ao assistente do
// aluno e ao do visitante.
async function lerRespostaSse(resposta, { onTexto, onAcoes, onFim, onErro }) {
  if (!resposta.ok || !resposta.body) {
    onErro?.({ codigo: "rede", mensagem: "Não foi possível falar com o assistente agora." });
    return;
  }

  const leitor = resposta.body.getReader();
  const decodificador = new TextDecoder();
  let bufer = "";

  // Sem try/catch aqui, uma queda de conexao no meio do streaming (wifi,
  // deploy/restart do backend, timeout de proxy) fazia leitor.read()
  // rejeitar e a excecao subir sem tratamento - PainelAssistente.jsx nunca
  // chegava no setEnviando(false) logo apos o await, travando o chat
  // (indicador "digitando" preso, novo envio bloqueado) pelo resto da
  // sessao. onErro aqui aciona a MESMA limpeza que o evento SSE "erro" ja
  // aciona (ver onErro em enviarPergunta, PainelAssistente.jsx).
  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;

      bufer += decodificador.decode(value, { stream: true });

      let indiceSeparador = bufer.indexOf("\n\n");
      while (indiceSeparador !== -1) {
        processarBlocoSse(bufer.slice(0, indiceSeparador), { onTexto, onAcoes, onFim, onErro });
        bufer = bufer.slice(indiceSeparador + 2);
        indiceSeparador = bufer.indexOf("\n\n");
      }
    }
  } catch {
    onErro?.({ codigo: "rede", mensagem: "A conexão com o assistente foi interrompida. Tente de novo." });
  }
}

function processarBlocoSse(bloco, { onTexto, onAcoes, onFim, onErro }) {
  let evento = null;
  let dadosBruto = "";

  for (const linha of bloco.split("\n")) {
    if (linha.startsWith("event:")) {
      evento = linha.slice(6).trim();
    } else if (linha.startsWith("data:")) {
      dadosBruto += linha.slice(5).trim();
    }
  }

  if (!evento) return;

  let dados;
  try {
    dados = dadosBruto ? JSON.parse(dadosBruto) : {};
  } catch {
    return;
  }

  if (evento === "texto") onTexto?.(dados.texto || "");
  else if (evento === "acoes") onAcoes?.(dados.acoes || []);
  else if (evento === "fim") onFim?.({ conversaId: dados.conversaId, mensagemId: dados.mensagemId, semResposta: dados.semResposta, texto: dados.texto });
  else if (evento === "erro") onErro?.({ codigo: dados.codigo, mensagem: dados.mensagem });
}
