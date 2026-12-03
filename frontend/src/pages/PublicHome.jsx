import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TbArrowRight, TbCertificate, TbChartBar, TbSparkles } from "react-icons/tb";
import GlobalHeader from "../components/GlobalHeader.jsx";
import Botao from "../components/Botao.jsx";
import FaixaBaixarApp from "../components/FaixaBaixarApp.jsx";
import CarrosselDestaques from "../components/CarrosselDestaques.jsx";
import ModalCursoPublico from "../components/ModalCursoPublico.jsx";
import { InlineMessage } from "../components/Primitives.jsx";
import RodapePublico from "../components/RodapePublico.jsx";
import { PUBLIC_PILLARS, isCursoVisivelNoCatalogoPublico } from "../data/appConfig.js";
import homeBannerImage from "../assets/home-publica-banner.jpg";
import { apiRequest } from "../lib/api.js";
import { TIPOS_CATALOGO, contarPorTipo, selecionarDestaques } from "../lib/catalogoPublico.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

const ICONE_PILAR = { ia: TbSparkles, certificado: TbCertificate, progresso: TbChartBar };

/* Home publica (docs/historico/home-publica, decisoes de 11/11 e 01/12): vitrine curta
   focada em ver e comprar cursos. Topo mais baixo; logo abaixo, os cursos em
   destaque (destacados pelo Admin + publicados mais novos, ate 6) num
   carrossel com filtro por tipo; "Ver catalogo completo" leva para /cursos;
   diferenciais; rodape. Sem cursos ficticios enquanto carrega (cartoes em
   esqueleto). Secoes aparecem ao rolar e os cards reagem ao mouse; com
   "reduzir movimento" no sistema, sem animacao. */
export default function PublicHome({ hasSession, isDemoMode, onNavigate }) {
  useDocumentTitle("CodeRyse Academy | Cursos digitais");
  const reduzirMovimento = useReducedMotion();

  const [cursos, setCursos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [erro, setErro] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [cursoModal, setCursoModal] = useState(null);

  useEffect(() => {
    let ignorar = false;

    apiRequest("/Cursos")
      .then((resposta) => {
        if (ignorar) return;
        setCursos(Array.isArray(resposta) ? resposta : []);
        setStatus("ready");
      })
      .catch((err) => {
        if (ignorar) return;
        setErro(err.message || "Não foi possível carregar os cursos agora.");
        setStatus("ready");
      });

    return () => {
      ignorar = true;
    };
  }, []);

  const visiveis = useMemo(() => cursos.filter(isCursoVisivelNoCatalogoPublico), [cursos]);
  const contagem = useMemo(() => contarPorTipo(visiveis), [visiveis]);
  const destaques = useMemo(() => selecionarDestaques(cursos, tipo), [cursos, tipo]);

  const aparecerAoRolar = reduzirMovimento
    ? {}
    : {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.45, ease: "easeOut" }
      };

  function comprar(curso) {
    setCursoModal(null);
    onNavigate(`/cadastro/${curso.id}`);
  }

  function irParaDestaques() {
    document.getElementById("cursos")?.scrollIntoView({ behavior: reduzirMovimento ? "auto" : "smooth", block: "start" });
  }

  return (
    <>
      <a href="#conteudo-principal" className="pular-para-conteudo">
        Pular para o conteúdo principal
      </a>

      <GlobalHeader hasSession={hasSession} isDemoMode={isDemoMode} onNavigate={onNavigate} />

      <main id="conteudo-principal">
        <section className="secao-hero secao-hero--compacta" aria-labelledby="titulo-hero">
          <img className="secao-hero__banner" src={homeBannerImage} alt="" aria-hidden="true" />

          <motion.div className="secao-hero__conteudo" {...aparecerAoRolar}>
            <p className="secao-hero__tag">Cursos digitais com acompanhamento</p>
            <h1 className="secao-hero__titulo secao-hero__titulo--compacto" id="titulo-hero">
              Aprenda tecnologia com trilhas práticas
            </h1>
            <p className="secao-hero__descricao">Comece grátis ou compre seu curso e acompanhe tudo no painel.</p>

            {isDemoMode ? (
              <InlineMessage tone="info">Modo apresentação ativo: a experiência roda localmente para demonstração.</InlineMessage>
            ) : null}

            <div className="secao-hero__acoes">
              <Botao className="linha-icone-texto" onClick={irParaDestaques} style={{ gap: "0.5rem" }} tamanho="grande" variante="sucesso">
                <TbArrowRight size={18} aria-hidden="true" /> Ver cursos em destaque
              </Botao>
            </div>
          </motion.div>
        </section>

        <motion.section className="secao-cursos secao-cursos--destaques" id="cursos" aria-labelledby="titulo-cursos" {...aparecerAoRolar}>
          <div className="secao-cursos__inner">
            <header className="secao-cabecalho">
              <div>
                <p className="secao-cabecalho__etiqueta">Vitrine</p>
                <h2 className="secao-cabecalho__titulo" id="titulo-cursos">
                  Cursos em destaque
                </h2>
              </div>
              <p className="secao-cabecalho__subtitulo">Escolhidos pela equipe CodeRyse.</p>
            </header>

            <div aria-label="Filtrar por tipo de curso" className="abas-matriculas filtro-vitrine" role="group">
              {TIPOS_CATALOGO.map((item) => (
                <button
                  aria-pressed={tipo === item.id}
                  className={`abas-matriculas__aba${tipo === item.id ? " abas-matriculas__aba--ativa" : ""}`}
                  key={item.id}
                  onClick={() => setTipo(item.id)}
                  type="button"
                >
                  {item.rotulo} <span className="abas-matriculas__contagem">{Math.min(contagem[item.id], 6)}</span>
                </button>
              ))}
            </div>

            {erro ? <InlineMessage tone="error">{erro}</InlineMessage> : null}

            {status === "loading" ? (
              <ul aria-label="Carregando cursos em destaque" className="grade-cursos carrossel-destaques__grade" role="list">
                {[1, 2, 3].map((indice) => (
                  <li key={indice}>
                    <div aria-hidden="true" className="cartao-curso cartao-curso--esqueleto" />
                  </li>
                ))}
              </ul>
            ) : destaques.length > 0 ? (
              <CarrosselDestaques cursos={destaques} onAbrirDetalhe={setCursoModal} onComprar={comprar} />
            ) : !erro ? (
              <p className="texto-vazio">{TIPOS_CATALOGO.find((item) => item.id === tipo).vazio}</p>
            ) : null}

            <div className="secao-cursos__acao-catalogo">
              <Botao onClick={() => onNavigate("/cursos")} tamanho="grande" variante="fantasma">
                Ver catálogo completo <TbArrowRight aria-hidden="true" size={18} />
              </Botao>
            </div>
          </div>
        </motion.section>

        <motion.section className="secao-pilares" id="sobre" aria-labelledby="titulo-pilares" {...aparecerAoRolar}>
          <div className="secao-pilares__inner">
            <h2 className="visualmente-oculto" id="titulo-pilares">Diferenciais da plataforma</h2>
            <ul className="grade-pilares grade-pilares--publica" role="list">
              {PUBLIC_PILLARS.map((pilar) => {
                const Icone = ICONE_PILAR[pilar.icone] || TbSparkles;
                return (
                  <li key={pilar.title} className="cartao-pilar">
                    <h3 className="cartao-pilar__titulo linha-icone-texto">
                      <Icone aria-hidden="true" className="cartao-pilar__icone" size={20} /> {pilar.title}
                    </h3>
                    <p className="cartao-pilar__descricao">{pilar.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </motion.section>

        <FaixaBaixarApp animacao={aparecerAoRolar} onNavigate={onNavigate} />
      </main>

      <ModalCursoPublico curso={cursoModal} onComprar={comprar} onFechar={() => setCursoModal(null)} />

      <RodapePublico onNavigate={onNavigate} />
    </>
  );
}
