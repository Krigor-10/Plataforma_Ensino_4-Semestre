import { useEffect, useRef, useState } from "react";
import { TbAlertTriangle, TbSend2, TbX } from "react-icons/tb";
import Botao from "../Botao.jsx";
import BotaoAssistente from "./BotaoAssistente.jsx";
import { enviarMensagemVisitanteStream, obterDisponibilidadeAssistenteVisitante } from "../../lib/chatbotApi.js";
import { limparMarcadoresAssistente, renderizarTextoComNegrito } from "../../lib/textoComNegrito.jsx";

/* Assistente CodeRyse para o VISITANTE (Home, Entrar e Cadastro, sem login;
   pendencia 14 de 30/11, docs/historico/chatbot-home-publica). Mesmo botao e mesmo
   visual do assistente do aluno (BotaoAssistente + classes assistente-
   painel__*), mas sem conta: nada de "Meus chamados", feedback ou historico
   no servidor. A conversa fica so nesta aba do navegador (sessionStorage),
   para continuar ao passar da Home para Entrar ou Cadastro. So aparece se o
   Admin deixou "Assistente na pagina inicial" ligado. */
const LIMITE_CARACTERES_PERGUNTA_VISITANTE = 500;
const CHAVE_CONVERSA = "coderyse:assistente-visitante";
const MENSAGENS_DE_HISTORICO = 6;

const SUGESTOES_VISITANTE = ["Quais cursos são grátis?", "Como funciona o certificado?", "Como me inscrevo?"];

// Rotas que o servidor aceita para o visitante (ChatbotAcoesParser.
// RotasPermitidasVisitante) e para onde cada uma leva no site.
const DESTINO_POR_ROTA = {
  cadastro: "/cadastro",
  entrar: "/login",
  cursos: "/#cursos"
};

function lerConversaGuardada() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CHAVE_CONVERSA) || "[]");
    return Array.isArray(guardada) ? guardada.filter((mensagem) => mensagem && typeof mensagem.texto === "string") : [];
  } catch {
    return [];
  }
}

function guardarConversa(mensagens) {
  try {
    sessionStorage.setItem(
      CHAVE_CONVERSA,
      JSON.stringify(mensagens.filter((mensagem) => !mensagem.aguardandoResposta).slice(-20))
    );
  } catch {
    // sem sessionStorage: a conversa so nao continua entre as telas
  }
}

export default function AssistenteVisitante({ onNavigate }) {
  const [disponivel, setDisponivel] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState(lerConversaGuardada);
  const [textoInput, setTextoInput] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const refListaMensagens = useRef(null);
  const refInput = useRef(null);
  const refCancelar = useRef(null);

  useEffect(() => {
    let ativo = true;
    obterDisponibilidadeAssistenteVisitante()
      .then((resultado) => {
        if (ativo) setDisponivel(resultado);
      })
      .catch(() => {});
    return () => {
      ativo = false;
      refCancelar.current?.abort();
    };
  }, []);

  useEffect(() => {
    guardarConversa(mensagens);
    const lista = refListaMensagens.current;
    if (lista) {
      lista.scrollTop = lista.scrollHeight;
    }
  }, [mensagens]);

  useEffect(() => {
    if (aberto) {
      refInput.current?.focus();
    }
  }, [aberto]);

  if (!disponivel) {
    return null;
  }

  async function enviarPergunta(textoEscolhido) {
    const texto = (textoEscolhido ?? textoInput).trim();
    if (!texto || enviando) {
      return;
    }

    const historico = mensagens
      .filter((mensagem) => !mensagem.aguardandoResposta && mensagem.texto)
      .slice(-MENSAGENS_DE_HISTORICO)
      .map((mensagem) => ({ papel: mensagem.papel, texto: limparMarcadoresAssistente(mensagem.texto) }));

    const idResposta = `r-${Date.now()}`;
    setErro(null);
    setTextoInput("");
    setEnviando(true);
    setMensagens((atual) => [
      ...atual,
      { id: `p-${Date.now()}`, papel: "user", texto },
      { id: idResposta, papel: "assistant", texto: "", acoes: [], aguardandoResposta: true }
    ]);

    function atualizarResposta(transformar) {
      setMensagens((atual) => atual.map((mensagem) => (mensagem.id === idResposta ? transformar(mensagem) : mensagem)));
    }

    refCancelar.current = new AbortController();
    let falhou = false;

    await enviarMensagemVisitanteStream(
      { texto, historico },
      {
        onTexto: (trecho) => atualizarResposta((mensagem) => ({ ...mensagem, texto: mensagem.texto + trecho, aguardandoResposta: false })),
        onAcoes: (acoes) => atualizarResposta((mensagem) => ({ ...mensagem, acoes })),
        onFim: ({ texto: textoFinal } = {}) =>
          atualizarResposta((mensagem) => ({ ...mensagem, texto: textoFinal ?? mensagem.texto, aguardandoResposta: false })),
        onErro: ({ mensagem }) => {
          falhou = true;
          setErro(mensagem || "Não foi possível falar com o assistente agora.");
        }
      },
      refCancelar.current.signal
    );

    if (falhou) {
      // Tira a resposta vazia; a pergunta fica, com o aviso embaixo.
      setMensagens((atual) => atual.filter((mensagem) => mensagem.id !== idResposta || mensagem.texto));
    }
    setEnviando(false);
  }

  function irPara(rota) {
    const destino = DESTINO_POR_ROTA[rota];
    if (!destino) {
      return;
    }
    setAberto(false);
    if (destino === "/#cursos") {
      onNavigate?.("/");
      window.setTimeout(() => document.getElementById("cursos")?.scrollIntoView({ behavior: "smooth" }), 50);
      return;
    }
    onNavigate?.(destino);
  }

  const restamCaracteres = LIMITE_CARACTERES_PERGUNTA_VISITANTE - textoInput.length;

  return (
    <>
      {aberto ? (
        <aside className="assistente-painel" role="dialog" aria-label="Assistente CodeRyse">
          <header className="assistente-painel__cabecalho">
            <div className="assistente-painel__cabecalho-topo">
              <h2>Assistente CodeRyse</h2>
              <button type="button" className="assistente-painel__fechar" onClick={() => setAberto(false)} aria-label="Fechar">
                <TbX aria-hidden="true" size={20} />
              </button>
            </div>
          </header>

          <div className="assistente-painel__mensagens" ref={refListaMensagens} aria-live="polite">
            <div className="assistente-mensagem assistente-mensagem--assistente">
              <p>
                Oi! Eu sou o Assistente CodeRyse. Posso tirar suas dúvidas sobre os cursos, preços, certificado e como se
                inscrever.
              </p>
              {mensagens.length === 0 ? (
                <div className="assistente-mensagem__acoes">
                  {SUGESTOES_VISITANTE.map((sugestao) => (
                    <Botao key={sugestao} tamanho="pequeno" variante="secundario" onClick={() => enviarPergunta(sugestao)}>
                      {sugestao}
                    </Botao>
                  ))}
                </div>
              ) : null}
            </div>

            {mensagens.map((mensagem) => (
              <div
                key={mensagem.id}
                className={`assistente-mensagem assistente-mensagem--${mensagem.papel === "user" ? "usuario" : "assistente"}`}
              >
                {mensagem.aguardandoResposta ? (
                  <p className="assistente-painel__digitando" aria-label="Assistente digitando">
                    <span /><span /><span />
                  </p>
                ) : (
                  <p>{renderizarTextoComNegrito(limparMarcadoresAssistente(mensagem.texto))}</p>
                )}

                {mensagem.acoes?.length > 0 ? (
                  <div className="assistente-mensagem__acoes">
                    {mensagem.acoes.map((acao) => (
                      <Botao key={acao.rota} tamanho="pequeno" variante="secundario" onClick={() => irPara(acao.rota)}>
                        {acao.rotulo}
                      </Botao>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {erro ? (
              <div className="assistente-painel__erro" role="alert">
                <TbAlertTriangle aria-hidden="true" size={16} />
                <span>{erro}</span>
              </div>
            ) : null}
          </div>

          <form
            className="assistente-painel__form"
            onSubmit={(evento) => {
              evento.preventDefault();
              enviarPergunta();
            }}
          >
            <label htmlFor="assistente-visitante-input" className="visualmente-oculto">Pergunta para o Assistente CodeRyse</label>
            <textarea
              id="assistente-visitante-input"
              ref={refInput}
              value={textoInput}
              onChange={(evento) => setTextoInput(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter" && !evento.shiftKey) {
                  evento.preventDefault();
                  enviarPergunta();
                }
              }}
              placeholder="Digite sua pergunta..."
              maxLength={LIMITE_CARACTERES_PERGUNTA_VISITANTE}
              disabled={enviando}
              rows={1}
            />
            <span className={`assistente-painel__contador${restamCaracteres <= 50 ? " assistente-painel__contador--limite" : ""}`}>
              {restamCaracteres}
            </span>
            <button
              type="submit"
              className="assistente-painel__enviar"
              disabled={enviando || !textoInput.trim()}
              aria-label="Enviar pergunta"
            >
              <TbSend2 aria-hidden="true" size={18} />
            </button>
          </form>
        </aside>
      ) : null}

      <BotaoAssistente aberto={aberto} onClick={() => setAberto((atual) => !atual)} />
    </>
  );
}
