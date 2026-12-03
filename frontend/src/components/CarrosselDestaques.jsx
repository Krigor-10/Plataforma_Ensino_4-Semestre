import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TbChevronLeft, TbChevronRight } from "react-icons/tb";
import CartaoCursoPublico from "./CartaoCursoPublico.jsx";

const INTERVALO_MS = 6000;

// Quantos cards cabem por vez: 3 no computador, 2 no tablet, 1 no celular.
function calcular() {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

function usePorPagina() {
  const [porPagina, setPorPagina] = useState(calcular);

  useEffect(() => {
    const aoRedimensionar = () => setPorPagina(calcular());
    window.addEventListener("resize", aoRedimensionar);
    return () => window.removeEventListener("resize", aoRedimensionar);
  }, []);

  return porPagina;
}

/* Carrossel dos cursos em destaque da Home (docs/historico/home-publica, decisao de
   01/12): ate 6 cursos, 3 por vez; passa sozinho a cada 6 s e para com o
   mouse ou o foco em cima; setas, pontinhos e arrastar com o dedo. Com
   "reduzir movimento" ligado no sistema, nao passa sozinho nem anima. */
export default function CarrosselDestaques({ cursos, onAbrirDetalhe, onComprar }) {
  const porPagina = usePorPagina();
  const reduzirMovimento = useReducedMotion();
  const [pagina, setPagina] = useState(0);
  const [pausado, setPausado] = useState(false);
  const toqueInicioX = useRef(null);

  const totalPaginas = Math.max(1, Math.ceil(cursos.length / porPagina));
  const paginaSegura = Math.min(pagina, totalPaginas - 1);
  const visiveis = cursos.slice(paginaSegura * porPagina, paginaSegura * porPagina + porPagina);

  useEffect(() => {
    setPagina(0);
  }, [cursos, porPagina]);

  useEffect(() => {
    if (pausado || reduzirMovimento || totalPaginas <= 1) return undefined;
    const id = window.setInterval(() => setPagina((atual) => (atual + 1) % totalPaginas), INTERVALO_MS);
    return () => window.clearInterval(id);
  }, [pausado, reduzirMovimento, totalPaginas]);

  function irPara(proxima) {
    setPagina((proxima + totalPaginas) % totalPaginas);
  }

  return (
    <div
      aria-roledescription="carrossel"
      className="carrossel-destaques"
      onBlur={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onTouchEnd={(evento) => {
        if (toqueInicioX.current === null) return;
        const deslocamento = evento.changedTouches[0].clientX - toqueInicioX.current;
        toqueInicioX.current = null;
        if (Math.abs(deslocamento) > 40) {
          irPara(paginaSegura + (deslocamento < 0 ? 1 : -1));
        }
      }}
      onTouchStart={(evento) => {
        toqueInicioX.current = evento.touches[0].clientX;
      }}
    >
      <div className="carrossel-destaques__area">
        {totalPaginas > 1 ? (
          <button aria-label="Cursos anteriores" className="carrossel-destaques__seta carrossel-destaques__seta--esquerda" onClick={() => irPara(paginaSegura - 1)} type="button">
            <TbChevronLeft aria-hidden="true" size={22} />
          </button>
        ) : null}

        {/* popLayout: a pagina nova entra na hora, sem esperar a saida da
            anterior terminar (com mode="wait", aba em segundo plano pausava a
            animacao e o carrossel nao trocava). */}
        <AnimatePresence initial={false} mode="popLayout">
          <motion.ul
            animate={{ opacity: 1, x: 0 }}
            aria-label="Cursos em destaque"
            aria-live={pausado ? "polite" : "off"}
            className="grade-cursos carrossel-destaques__grade"
            exit={reduzirMovimento ? { opacity: 1 } : { opacity: 0, x: -24 }}
            initial={reduzirMovimento ? false : { opacity: 0, x: 24 }}
            key={`${paginaSegura}-${porPagina}`}
            role="list"
            style={{ gridTemplateColumns: `repeat(${porPagina}, minmax(0, 1fr))` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {visiveis.map((curso) => (
              <li key={curso.id}>
                <CartaoCursoPublico curso={curso} onAbrirDetalhe={onAbrirDetalhe} onComprar={onComprar} />
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>

        {totalPaginas > 1 ? (
          <button aria-label="Próximos cursos" className="carrossel-destaques__seta carrossel-destaques__seta--direita" onClick={() => irPara(paginaSegura + 1)} type="button">
            <TbChevronRight aria-hidden="true" size={22} />
          </button>
        ) : null}
      </div>

      {totalPaginas > 1 ? (
        <div className="carrossel-destaques__pontos" role="group" aria-label="Páginas do carrossel">
          {Array.from({ length: totalPaginas }, (_, indice) => (
            <button
              aria-current={indice === paginaSegura ? "true" : undefined}
              aria-label={`Página ${indice + 1} de ${totalPaginas}`}
              className={`carrossel-destaques__ponto${indice === paginaSegura ? " carrossel-destaques__ponto--ativo" : ""}`}
              key={indice}
              onClick={() => irPara(indice)}
              type="button"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
