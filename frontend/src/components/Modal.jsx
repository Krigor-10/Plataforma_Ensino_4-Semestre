/* ============================================================
   MODAL — Diálogo acessível reutilizável
   Fecha com Escape, prende foco internamente (focus trap) e
   bloqueia interação com o fundo via aria-modal="true".
   ============================================================ */
import { useEffect } from "react";
import { TbArrowLeft, TbX } from "react-icons/tb";
import { useFocusTrap } from "../hooks/useFocusTrap.js";
import { useBloqueioScroll } from "../hooks/useBloqueioScroll.js";

export default function Modal({ titulo, subtitulo, onFechar, children, className, acoes, rodape, fecharComoVoltar = false, fecharAoClicarFora = false }) {
  const refModal = useFocusTrap();

  useEffect(() => {
    function fecharComEsc(evento) {
      if (evento.key === "Escape") onFechar();
    }
    document.addEventListener("keydown", fecharComEsc);
    return () => document.removeEventListener("keydown", fecharComEsc);
  }, [onFechar]);

  useBloqueioScroll(true);

  return (
    <div
      className="modal-fundo"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titulo"
      /* Por padrao nao fecha o modal (clicar fora nao tem esse comportamento
         aqui, so Escape/botao fecham) — isola qualquer clique dentro do modal
         (incluindo o fundo) de listeners de "clique fora" em document, como
         os menus de contexto "..." de SecaoCursos/SecaoModulos/
         SecaoAvaliacoesProfessor e o TooltipGlobal, que senao fechariam/
         esconderiam ao interagir com o modal. `fecharAoClicarFora` (janela de
         previa do modulo, docs/historico/TelaConteudosProfessor/PROMPT-agente-tela-
         modulo-lista-e-janela.md) inverte isso so quando o clique bate
         exatamente no fundo (target === currentTarget, nunca borbulhado de
         dentro da caixa) - cliques dentro continuam so fechando pelo X/Esc. */
      onClick={(e) => {
        if (fecharAoClicarFora && e.target === e.currentTarget) {
          onFechar();
          return;
        }
        e.stopPropagation();
      }}
    >
      <article ref={refModal} className={`modal-caixa${className ? ` ${className}` : ""}`}>
        <header className="modal-cabecalho">
          <div className="modal-cabecalho__titulos">
            <h2 className="modal-titulo" id="modal-titulo">{titulo}</h2>
            {subtitulo ? <p className="modal-subtitulo">{subtitulo}</p> : null}
          </div>
          {acoes && <div className="modal-cabecalho__acoes">{acoes}</div>}
          <button
            className="modal-fechar"
            onClick={onFechar}
            aria-label={fecharComoVoltar ? "Voltar" : "Fechar modal"}
            type="button"
          >
            {fecharComoVoltar ? <TbArrowLeft aria-hidden="true" size={18} /> : <TbX aria-hidden="true" size={18} />}
          </button>
        </header>
        <div className="modal-conteudo">{children}</div>
        {rodape}
      </article>
    </div>
  );
}
