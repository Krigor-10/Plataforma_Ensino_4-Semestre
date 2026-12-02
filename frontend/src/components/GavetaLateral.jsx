import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TbX } from "react-icons/tb";
import { useBloqueioScroll } from "../hooks/useBloqueioScroll.js";
import { useFocusTrap } from "../hooks/useFocusTrap.js";

/* ============================================================
   GAVETA LATERAL (drawer / off-canvas) — pedido de 01/12
   Painel que desliza da direita sobre a página, com fundo escurecido.
   Usada nas "Avaliações do curso" e no "Devolver ao professor".
   - fecha no X e no Esc; no clique no fundo só com `fecharAoClicarFora`
     (formulário deixa false para não perder o que foi digitado);
   - cabeçalho e rodapé fixos, só o corpo rola; a página de trás trava;
   - foco preso dentro da gaveta e devolvido a quem abriu ao fechar;
   - vai direto para o <body> (portal), para não ficar presa na caixa da
     tela; no celular (<= 640px) ocupa a tela toda;
   - camada 900: a janela Modal (1000) abre por cima dela.
   ============================================================ */
function ConteudoGaveta({ cabecalho, children, className, onFechar, rodape, rotuloFechar, subtitulo, titulo, rotulo }) {
  const refGaveta = useFocusTrap(true);
  const idTitulo = useId();
  const reduzirMovimento = useReducedMotion();
  useBloqueioScroll(true);

  return (
    <motion.aside
      animate={{ x: 0 }}
      aria-label={rotulo}
      aria-labelledby={rotulo ? undefined : idTitulo}
      aria-modal="true"
      className={`gaveta-lateral${className ? ` ${className}` : ""}`}
      exit={{ x: "100%" }}
      initial={{ x: reduzirMovimento ? 0 : "100%" }}
      ref={refGaveta}
      role="dialog"
      transition={reduzirMovimento ? { duration: 0 } : { type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.32 }}
    >
      <header className="gaveta-lateral__topo">
        <div className="gaveta-lateral__linha-titulo">
          <div className="gaveta-lateral__titulos">
            <h2 className="gaveta-lateral__titulo" id={idTitulo}>
              {titulo}
            </h2>
            {subtitulo ? <p className="gaveta-lateral__subtitulo">{subtitulo}</p> : null}
          </div>
          <button aria-label={rotuloFechar} className="gaveta-lateral__fechar" onClick={onFechar} type="button">
            <TbX aria-hidden="true" size={18} />
          </button>
        </div>
        {cabecalho}
      </header>
      <div className="gaveta-lateral__corpo">{children}</div>
      {rodape ? <div className="gaveta-lateral__rodape">{rodape}</div> : null}
    </motion.aside>
  );
}

export default function GavetaLateral({
  aberto,
  cabecalho = null,
  children,
  className = "",
  fecharAoClicarFora = true,
  onFechar,
  rodape = null,
  rotulo,
  rotuloFechar = "Fechar",
  subtitulo = null,
  titulo,
  travarEsc = false
}) {
  const reduzirMovimento = useReducedMotion();

  // Esc fecha (exceto com `travarEsc`, ex.: janela de edição aberta por
  // cima, que tem o próprio Esc).
  useEffect(() => {
    if (!aberto || travarEsc) return undefined;
    function aoTeclar(evento) {
      if (evento.key === "Escape") onFechar?.();
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onFechar, travarEsc]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {aberto ? (
        <motion.div
          animate={{ opacity: 1 }}
          aria-hidden="true"
          className="gaveta-lateral__fundo"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          key="fundo"
          onClick={fecharAoClicarFora ? onFechar : undefined}
          transition={{ duration: reduzirMovimento ? 0 : 0.2 }}
        />
      ) : null}
      {aberto ? (
        <ConteudoGaveta
          cabecalho={cabecalho}
          className={className}
          key="gaveta"
          onFechar={onFechar}
          rodape={rodape}
          rotulo={rotulo}
          rotuloFechar={rotuloFechar}
          subtitulo={subtitulo}
          titulo={titulo}
        >
          {children}
        </ConteudoGaveta>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}
