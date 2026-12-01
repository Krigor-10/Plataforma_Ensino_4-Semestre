import { useEffect, useRef, useState } from "react";
import {
  TbArrowBackUp,
  TbBulb,
  TbCircleCheckFilled,
  TbHistory,
  TbLockOpen,
  TbMessageStar,
  TbNotes,
  TbPencil,
  TbStarFilled,
  TbTrophy,
  TbX
} from "react-icons/tb";
import Botao from "./Botao.jsx";
import CamposAvaliacaoCoordenador from "./CamposAvaliacaoCoordenador.jsx";
import Modal from "./Modal.jsx";
import { InlineMessage } from "./Primitives.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { ApiError, apiRequest } from "../lib/api.js";
import {
  TAMANHO_MAXIMO_TEXTO_AVALIACAO,
  montarAvaliacaoParaEnvio,
  validarAvaliacaoCoordenador
} from "../lib/avaliacaoCoordenador.js";
import { iniciaisNome, parseApiDate } from "../lib/format.js";

/* "Avaliacoes do curso" (item 18 das pendencias, 30/11; modelo
   docs/pendencias/painel modelo feedback.png): no lugar do painel que ficava
   sempre aberto, um botao "Avaliacoes (N)" + a media no cabecalho do curso.
   O clique abre um painel a direita com a avaliacao mais recente em destaque
   e o historico. Decisoes do usuario: Encerramento = "Aprovada", Devolucao =
   "Devolvido" (sem "Reprovada"); editar guarda a versao anterior (o painel
   mostra "versoes anteriores"). So o autor edita (podeEditar do servidor);
   o professor so consulta. Destaque no botao quando ha devolucao nova que a
   pessoa ainda nao abriu (guardado so neste navegador). */

const SITUACAO = {
  Encerramento: { rotulo: "Aprovada", classe: "aprovada", Icone: TbCircleCheckFilled },
  Devolucao: { rotulo: "Devolvido", classe: "devolvido", Icone: TbArrowBackUp },
  // Auditoria de 01/12 (item 6): reabertura de curso encerrado.
  Reabertura: { rotulo: "Reaberto", classe: "devolvido", Icone: TbLockOpen }
};

const CHAVE_VISTO = (cursoId) => `coderyse:avaliacoes-curso-vistas:${cursoId}`;

function situacaoDe(feedback) {
  return SITUACAO[feedback.momento] || { rotulo: feedback.momento, classe: "aprovada", Icone: TbCircleCheckFilled };
}

function numeroNota(valor) {
  return valor === null || valor === undefined || valor === "" ? null : Number(valor);
}

function formatNota(valor) {
  return valor.toFixed(1).replace(".", ",");
}

export function formatDataHora(valor) {
  const data = parseApiDate(valor);
  if (!data) {
    return "-";
  }
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(data);
  const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(data);
  return `${dia} às ${hora}`;
}

function formatData(valor) {
  const data = parseApiDate(valor);
  return data ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(data) : "-";
}

function lerVisto(cursoId) {
  try {
    return Number(window.localStorage.getItem(CHAVE_VISTO(cursoId))) || 0;
  } catch {
    return 0;
  }
}

function gravarVisto(cursoId, id) {
  try {
    window.localStorage.setItem(CHAVE_VISTO(cursoId), String(id));
  } catch {
    // Sem armazenamento (aba privada): o destaque so volta a aparecer.
  }
}

function paraFormulario(feedback) {
  return {
    nota: feedback.nota === null || feedback.nota === undefined ? "" : String(feedback.nota),
    pontosPositivos: feedback.pontosPositivos || "",
    pontosMelhoria: feedback.pontosMelhoria || "",
    observacoes: feedback.observacoes || "",
    motivoDevolucao: feedback.motivoDevolucao || ""
  };
}

function BlocosTexto({ item }) {
  return (
    <div className="avaliacoes-curso__blocos">
      <div className="avaliacoes-curso__bloco">
        <span className="avaliacoes-curso__bloco-rotulo">
          <TbTrophy aria-hidden="true" className="avaliacoes-curso__bloco-icone avaliacoes-curso__bloco-icone--positivo" size={16} /> Pontos positivos
        </span>
        <p>{item.pontosPositivos || "—"}</p>
      </div>
      <div className="avaliacoes-curso__bloco">
        <span className="avaliacoes-curso__bloco-rotulo">
          <TbBulb aria-hidden="true" className="avaliacoes-curso__bloco-icone avaliacoes-curso__bloco-icone--melhoria" size={16} /> Pontos de melhoria
        </span>
        <p>{item.pontosMelhoria || "—"}</p>
      </div>
      <div className="avaliacoes-curso__bloco">
        <span className="avaliacoes-curso__bloco-rotulo">
          <TbNotes aria-hidden="true" className="avaliacoes-curso__bloco-icone" size={16} /> Observações
        </span>
        <p>{item.observacoes || "—"}</p>
      </div>
    </div>
  );
}

function NotaGrande({ valor }) {
  const nota = numeroNota(valor);
  if (nota === null) {
    return null;
  }
  return (
    <span className={`avaliacoes-curso__nota avaliacoes-curso__nota--${nota >= 7 ? "boa" : "baixa"}`}>
      {formatNota(nota)}
      <small>/10</small>
    </span>
  );
}

export default function AvaliacoesCursoCoordenador({ cursoId, cursoSubtitulo = "", cursoTitulo = "", feedbacks = [], onAtualizado, onSessionExpired }) {
  const { mostrarToast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [verVersoes, setVerVersoes] = useState(false);
  const [vistoAte, setVistoAte] = useState(() => lerVisto(cursoId));
  const [emEdicao, setEmEdicao] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const [erroEdicao, setErroEdicao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const refRaiz = useRef(null);

  useEffect(() => {
    setVistoAte(lerVisto(cursoId));
  }, [cursoId]);

  // Fecha ao clicar fora ou com Esc (a janela de edicao tem o proprio Esc).
  useEffect(() => {
    if (!aberto || emEdicao) {
      return undefined;
    }
    function aoClicar(evento) {
      if (refRaiz.current && !refRaiz.current.contains(evento.target)) {
        setAberto(false);
      }
    }
    function aoTeclar(evento) {
      if (evento.key === "Escape") {
        setAberto(false);
      }
    }
    document.addEventListener("mousedown", aoClicar);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicar);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [aberto, emEdicao]);

  if (feedbacks.length === 0) {
    return null;
  }

  const notas = feedbacks.map((feedback) => numeroNota(feedback.nota)).filter((nota) => nota !== null);
  const media = notas.length ? notas.reduce((soma, nota) => soma + nota, 0) / notas.length : null;
  const maiorId = Math.max(...feedbacks.map((feedback) => Number(feedback.id) || 0));
  const devolucaoNova = feedbacks.some(
    (feedback) => (feedback.momento === "Devolucao" || feedback.momento === "Reabertura") && Number(feedback.id) > vistoAte
  );
  // Numeracao do historico: a mais antiga e a 01.
  const numeroDe = (feedback) => String(feedbacks.length - feedbacks.indexOf(feedback)).padStart(2, "0");
  const destaque = feedbacks.find((feedback) => feedback.id === selecionadoId) || feedbacks[0];
  const historico = feedbacks.filter((feedback) => feedback !== destaque);
  const situacaoDestaque = situacaoDe(destaque);
  const versoes = destaque.versoes || [];

  function alternar() {
    setAberto((atual) => {
      const proximo = !atual;
      if (proximo) {
        setSelecionadoId(null);
        setVerVersoes(false);
        gravarVisto(cursoId, maiorId);
        setVistoAte(maiorId);
      }
      return proximo;
    });
  }

  function selecionar(feedback) {
    setSelecionadoId(feedback.id);
    setVerVersoes(false);
  }

  function abrirEdicao() {
    setEmEdicao(destaque);
    setFormulario(paraFormulario(destaque));
    setErroEdicao("");
  }

  function fecharEdicao() {
    if (salvando) {
      return;
    }
    setEmEdicao(null);
    setFormulario(null);
  }

  async function salvarEdicao() {
    const erro = validarAvaliacaoCoordenador(formulario);
    if (erro) {
      setErroEdicao(erro);
      return;
    }
    const avaliacao = montarAvaliacaoParaEnvio(formulario) || { nota: null };
    const motivo = formulario.motivoDevolucao.trim() || null;
    if (avaliacao.nota === null && !motivo) {
      setErroEdicao("Preencha a nota ou algum texto da avaliação.");
      return;
    }

    setSalvando(true);
    setErroEdicao("");
    try {
      await apiRequest(`/Cursos/${cursoId}/feedbacks/${emEdicao.id}`, {
        method: "PUT",
        body: JSON.stringify({ ...avaliacao, motivoDevolucao: motivo })
      });
      mostrarToast("Avaliação atualizada. A versão anterior foi guardada e o professor foi avisado.", "sucesso");
      setEmEdicao(null);
      setFormulario(null);
      onAtualizado?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErroEdicao(err.message || "Não foi possível salvar a avaliação agora.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="avaliacoes-curso" ref={refRaiz}>
      <div className="avaliacoes-curso__gatilhos">
        <button
          aria-expanded={aberto}
          aria-haspopup="dialog"
          className={`avaliacoes-curso__botao${devolucaoNova ? " avaliacoes-curso__botao--novo" : ""}`}
          onClick={alternar}
          title={devolucaoNova ? "Há uma devolução nova" : "Avaliações do coordenador"}
          type="button"
        >
          <TbMessageStar aria-hidden="true" size={18} />
          Avaliações
          <span className="avaliacoes-curso__contagem">{feedbacks.length}</span>
          {devolucaoNova ? <span className="visualmente-oculto">, há uma devolução nova</span> : null}
        </button>
        {media !== null ? (
          <span className="avaliacoes-curso__media" title="Média das notas do coordenador">
            <TbStarFilled aria-hidden="true" className="avaliacoes-curso__estrela" size={18} />
            <span>
              <strong>{formatNota(media)}</strong>
              <small>Média</small>
            </span>
          </span>
        ) : null}
      </div>

      {aberto ? (
        <div aria-label="Avaliações do curso" className="avaliacoes-curso__painel" role="dialog">
          <header className="avaliacoes-curso__painel-topo">
            <h3 className="linha-icone-texto">
              <TbMessageStar aria-hidden="true" size={18} /> Avaliações do curso
            </h3>
            <button aria-label="Fechar avaliações" className="avaliacoes-curso__fechar" onClick={() => setAberto(false)} type="button">
              <TbX aria-hidden="true" size={18} />
            </button>
          </header>

          <div className="avaliacoes-curso__corpo">
            {cursoTitulo ? (
              <div className="avaliacoes-curso__curso">
                <div>
                  <strong>{cursoTitulo}</strong>
                  {cursoSubtitulo ? <small>{cursoSubtitulo}</small> : null}
                </div>
                <span className="avaliacoes-curso__registros">
                  {feedbacks.length} {feedbacks.length === 1 ? "registro" : "registros"}
                </span>
              </div>
            ) : null}

            <section className={`avaliacoes-curso__destaque avaliacoes-curso__destaque--${situacaoDestaque.classe}`}>
              <p className="avaliacoes-curso__destaque-titulo">
                <situacaoDestaque.Icone aria-hidden="true" size={18} />
                {destaque === feedbacks[0] ? "Avaliação mais recente" : `Avaliação ${numeroDe(destaque)}`}
                <span className={`avaliacoes-curso__selo avaliacoes-curso__selo--${situacaoDestaque.classe}`}>{situacaoDestaque.rotulo}</span>
              </p>
              <div className="avaliacoes-curso__autor">
                <span aria-hidden="true" className="avaliacoes-curso__avatar">
                  {iniciaisNome(destaque.autorNome || "Coordenador")}
                </span>
                <div>
                  <strong>{destaque.autorNome || "Coordenador"}</strong>
                  <small>
                    {formatDataHora(destaque.criadoEm)}
                    {destaque.atualizadoEm ? ` · editada em ${formatDataHora(destaque.atualizadoEm)}` : ""}
                  </small>
                </div>
                <NotaGrande valor={destaque.nota} />
              </div>
              {destaque.motivoDevolucao ? (
                <div className="avaliacoes-curso__motivo">
                  <span className="avaliacoes-curso__bloco-rotulo">Motivo da devolução</span>
                  <p>{destaque.motivoDevolucao}</p>
                </div>
              ) : null}
              <BlocosTexto item={destaque} />

              <div className="avaliacoes-curso__acoes-destaque">
                {versoes.length > 0 ? (
                  <button
                    aria-expanded={verVersoes}
                    className="avaliacoes-curso__link"
                    onClick={() => setVerVersoes((atual) => !atual)}
                    type="button"
                  >
                    {verVersoes ? "Esconder versões anteriores" : `Ver versões anteriores (${versoes.length})`}
                  </button>
                ) : (
                  <span />
                )}
                {destaque.podeEditar ? (
                  <Botao className="linha-icone-texto" onClick={abrirEdicao} tamanho="pequeno" variante="secundario">
                    <TbPencil aria-hidden="true" size={15} /> Editar
                  </Botao>
                ) : null}
              </div>

              {verVersoes ? (
                <ol aria-label="Versões anteriores" className="avaliacoes-curso__versoes">
                  {versoes.map((versao) => (
                    <li className="avaliacoes-curso__versao" key={versao.id}>
                      <p className="avaliacoes-curso__versao-topo">
                        <span>
                          De {formatDataHora(versao.validaDesde)} até {formatDataHora(versao.substituidaEm)}
                        </span>
                        {numeroNota(versao.nota) !== null ? <strong>{formatNota(numeroNota(versao.nota))}/10</strong> : null}
                      </p>
                      {versao.motivoDevolucao ? <p className="avaliacoes-curso__versao-texto">Motivo: {versao.motivoDevolucao}</p> : null}
                      <BlocosTexto item={versao} />
                    </li>
                  ))}
                </ol>
              ) : null}
            </section>

            {historico.length > 0 ? (
              <section aria-label="Histórico do curso" className="avaliacoes-curso__historico">
                <h4 className="linha-icone-texto">
                  <TbHistory aria-hidden="true" size={16} /> Histórico do curso
                </h4>
                <ul role="list">
                  {historico.map((feedback) => {
                    const situacao = situacaoDe(feedback);
                    const nota = numeroNota(feedback.nota);
                    const detalhe = feedback.motivoDevolucao || (nota !== null ? `Nota: ${formatNota(nota)}/10` : "");

                    return (
                      <li key={feedback.id}>
                        <button className="avaliacoes-curso__historico-item" onClick={() => selecionar(feedback)} type="button">
                          <situacao.Icone aria-hidden="true" className={`avaliacoes-curso__historico-icone avaliacoes-curso__historico-icone--${situacao.classe}`} size={18} />
                          <span className="avaliacoes-curso__historico-texto">
                            <strong>
                              Avaliação {numeroDe(feedback)} · <span className={`avaliacoes-curso__texto--${situacao.classe}`}>{situacao.rotulo}</span>
                            </strong>
                            <small>
                              {formatData(feedback.criadoEm)}
                              {detalhe ? ` · ${detalhe}` : ""}
                            </small>
                          </span>
                          <span className={`avaliacoes-curso__selo avaliacoes-curso__selo--${situacao.classe}`}>{situacao.rotulo}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}

      {emEdicao && formulario ? (
        <Modal
          onFechar={fecharEdicao}
          titulo="Editar avaliação do curso"
          rodape={
            <footer className="modal-rodape">
              <Botao disabled={salvando} onClick={fecharEdicao} variante="fantasma">
                Cancelar
              </Botao>
              <Botao disabled={salvando} onClick={salvarEdicao} variante="primario">
                {salvando ? "Salvando..." : "Salvar avaliação"}
              </Botao>
            </footer>
          }
        >
          <p style={{ color: "var(--cor-texto-suave)" }}>
            A versão atual fica guardada no histórico, e o professor é avisado de que a avaliação foi atualizada.
          </p>
          {emEdicao.momento === "Devolucao" ? (
            <div className="campo">
              <label className="campo__rotulo" htmlFor="editar-avaliacao-motivo">
                Motivo da devolução
              </label>
              <textarea
                className="campo__entrada"
                disabled={salvando}
                id="editar-avaliacao-motivo"
                maxLength={TAMANHO_MAXIMO_TEXTO_AVALIACAO}
                onChange={(event) => setFormulario({ ...formulario, motivoDevolucao: event.target.value })}
                rows={3}
                value={formulario.motivoDevolucao}
              />
            </div>
          ) : null}
          <CamposAvaliacaoCoordenador
            desabilitado={salvando}
            idPrefixo="editar-avaliacao"
            onChange={(novo) => setFormulario({ ...formulario, ...novo })}
            valor={formulario}
          />
          {erroEdicao ? <InlineMessage tone="error">{erroEdicao}</InlineMessage> : null}
        </Modal>
      ) : null}
    </div>
  );
}
