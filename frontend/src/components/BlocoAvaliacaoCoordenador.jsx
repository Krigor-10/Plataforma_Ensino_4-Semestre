import { useCallback, useEffect, useState } from "react";
import { TbMessageStar, TbPencil } from "react-icons/tb";
import Botao from "./Botao.jsx";
import CamposAvaliacaoCoordenador from "./CamposAvaliacaoCoordenador.jsx";
import Modal from "./Modal.jsx";
import { InlineMessage } from "./Primitives.jsx";
import { EVENTO_NOTIFICACOES_NOVAS } from "../hooks/useStatusCertificados.js";
import { useToast } from "../hooks/useToast.jsx";
import { ApiError, apiRequest } from "../lib/api.js";
import {
  TAMANHO_MAXIMO_TEXTO_AVALIACAO,
  montarAvaliacaoParaEnvio,
  validarAvaliacaoCoordenador
} from "../lib/avaliacaoCoordenador.js";
import { formatDate } from "../lib/format.js";

/* Avaliacao do curso pelo coordenador (item 1 da auditoria de 28/11,
   decisoes de 29/11): registrada no Encerrar e no Devolver ao professor;
   o professor do curso e o Admin veem tudo, com a nota; so o autor edita.
   Mostra a mais nova aberta e as anteriores em "Ver anteriores". Sem
   avaliacao nenhuma, nao renderiza nada. `chaveRecarga` muda quando o curso
   e encerrado/devolvido, para buscar de novo. */

const ROTULO_MOMENTO = {
  Encerramento: "No encerramento",
  Devolucao: "Na devolução"
};

function paraFormulario(feedback) {
  return {
    nota: feedback.nota === null || feedback.nota === undefined ? "" : String(feedback.nota),
    pontosPositivos: feedback.pontosPositivos || "",
    pontosMelhoria: feedback.pontosMelhoria || "",
    observacoes: feedback.observacoes || "",
    motivoDevolucao: feedback.motivoDevolucao || ""
  };
}

function ItemAvaliacao({ feedback, onEditar }) {
  const nota = feedback.nota === null || feedback.nota === undefined ? null : Number(feedback.nota);
  const secoes = [
    ["Motivo da devolução", feedback.motivoDevolucao],
    ["Pontos positivos", feedback.pontosPositivos],
    ["Pontos de melhoria", feedback.pontosMelhoria],
    ["Observações", feedback.observacoes]
  ].filter(([, texto]) => Boolean(texto));

  return (
    <article className="avaliacao-coordenador__item">
      <header className="avaliacao-coordenador__item-topo">
        <div className="avaliacao-coordenador__meta">
          <span className="avaliacao-coordenador__momento">{ROTULO_MOMENTO[feedback.momento] || feedback.momento}</span>
          <span className="avaliacao-coordenador__autor">
            {feedback.autorNome || "Coordenador"} · {formatDate(feedback.criadoEm)}
            {feedback.atualizadoEm ? ` · editada em ${formatDate(feedback.atualizadoEm)}` : ""}
          </span>
        </div>
        {nota !== null ? (
          <span className={`avaliacao-coordenador__nota${nota >= 7 ? " avaliacao-coordenador__nota--boa" : " avaliacao-coordenador__nota--baixa"}`}>
            {nota.toFixed(1).replace(".", ",")}
            <small>/10</small>
          </span>
        ) : null}
        {feedback.podeEditar && onEditar ? (
          <Botao className="linha-icone-texto" onClick={() => onEditar(feedback)} tamanho="pequeno" variante="secundario">
            <TbPencil aria-hidden="true" size={15} /> Editar
          </Botao>
        ) : null}
      </header>
      {secoes.map(([rotulo, texto]) => (
        <div className="avaliacao-coordenador__secao" key={rotulo}>
          <h4 className="avaliacao-coordenador__rotulo">{rotulo}</h4>
          <p className="avaliacao-coordenador__texto">{texto}</p>
        </div>
      ))}
    </article>
  );
}

export default function BlocoAvaliacaoCoordenador({ chaveRecarga = "", cursoId, onSessionExpired }) {
  const { mostrarToast } = useToast();
  const [feedbacks, setFeedbacks] = useState([]);
  const [verAnteriores, setVerAnteriores] = useState(false);
  const [emEdicao, setEmEdicao] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const [erroEdicao, setErroEdicao] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(() => {
    let ativo = true;
    apiRequest(`/Cursos/${cursoId}/feedbacks`)
      .then((dados) => {
        if (ativo) {
          setFeedbacks(Array.isArray(dados) ? dados : []);
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
        }
        // 403/erro: o bloco e informativo - so nao aparece.
      });
    return () => {
      ativo = false;
    };
  }, [cursoId, onSessionExpired]);

  useEffect(() => carregar(), [carregar, chaveRecarga]);

  // O professor recebe o aviso pelo sino: recarrega quando chega notificacao.
  useEffect(() => {
    function aoChegarNotificacao() {
      carregar();
    }
    window.addEventListener(EVENTO_NOTIFICACOES_NOVAS, aoChegarNotificacao);
    return () => window.removeEventListener(EVENTO_NOTIFICACOES_NOVAS, aoChegarNotificacao);
  }, [carregar]);

  function abrirEdicao(feedback) {
    setEmEdicao(feedback);
    setFormulario(paraFormulario(feedback));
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
      mostrarToast("Avaliação atualizada. O professor foi avisado.", "sucesso");
      setEmEdicao(null);
      setFormulario(null);
      carregar();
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

  if (feedbacks.length === 0) {
    return null;
  }

  const [maisNova, ...anteriores] = feedbacks;

  return (
    <section aria-label="Avaliação do coordenador" className="avaliacao-coordenador">
      <h3 className="avaliacao-coordenador__titulo linha-icone-texto">
        <TbMessageStar aria-hidden="true" size={18} /> Avaliação do coordenador
      </h3>

      <ItemAvaliacao feedback={maisNova} onEditar={abrirEdicao} />

      {anteriores.length > 0 ? (
        <>
          <button
            aria-expanded={verAnteriores}
            className="avaliacao-coordenador__ver-anteriores"
            onClick={() => setVerAnteriores((atual) => !atual)}
            type="button"
          >
            {verAnteriores ? "Esconder anteriores" : `Ver anteriores (${anteriores.length})`}
          </button>
          {verAnteriores
            ? anteriores.map((feedback) => <ItemAvaliacao feedback={feedback} key={feedback.id} onEditar={abrirEdicao} />)
            : null}
        </>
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
          <p style={{ color: "var(--cor-texto-suave)" }}>O professor é avisado de que a avaliação foi atualizada.</p>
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
    </section>
  );
}
