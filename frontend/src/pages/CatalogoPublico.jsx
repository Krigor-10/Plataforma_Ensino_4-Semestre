import { useEffect, useMemo, useState } from "react";
import { TbSearch } from "react-icons/tb";
import CartaoCursoPublico from "../components/CartaoCursoPublico.jsx";
import GlobalHeader from "../components/GlobalHeader.jsx";
import ModalCursoPublico from "../components/ModalCursoPublico.jsx";
import { InlineMessage } from "../components/Primitives.jsx";
import RodapePublico from "../components/RodapePublico.jsx";
import { isCursoVisivelNoCatalogoPublico } from "../data/appConfig.js";
import { apiRequest } from "../lib/api.js";
import { TIPOS_CATALOGO, contarPorTipo, cursoDoTipo, filtrarPorBusca } from "../lib/catalogoPublico.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

/* Catalogo completo do visitante, rota /cursos (docs/historico/home-publica; filtro por
   tipo + busca decididos em 01/12). Mesma regra de visibilidade da Home e do
   cadastro (isCursoVisivelNoCatalogoPublico) e mesmo cartao/detalhe. */
export default function CatalogoPublico({ hasSession, isDemoMode, onNavigate }) {
  useDocumentTitle("Cursos | CodeRyse Academy");

  const [cursos, setCursos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [erro, setErro] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [busca, setBusca] = useState("");
  const [cursoModal, setCursoModal] = useState(null);

  useEffect(() => {
    let ignorar = false;

    apiRequest("/Cursos")
      .then((resposta) => {
        if (ignorar) return;
        setCursos((Array.isArray(resposta) ? resposta : []).filter(isCursoVisivelNoCatalogoPublico));
        setStatus("ready");
      })
      .catch((err) => {
        if (ignorar) return;
        setErro(err.message || "Não foi possível carregar o catálogo agora.");
        setStatus("ready");
      });

    return () => {
      ignorar = true;
    };
  }, []);

  const daBusca = useMemo(() => filtrarPorBusca(cursos, busca), [busca, cursos]);
  const contagem = useMemo(() => contarPorTipo(daBusca), [daBusca]);
  const filtrados = useMemo(() => daBusca.filter((curso) => cursoDoTipo(curso, tipo)), [daBusca, tipo]);

  function comprar(curso) {
    setCursoModal(null);
    onNavigate(`/cadastro/${curso.id}`);
  }

  return (
    <>
      <a href="#conteudo-principal" className="pular-para-conteudo">
        Pular para o conteúdo principal
      </a>

      <GlobalHeader hasSession={hasSession} isDemoMode={isDemoMode} onNavigate={onNavigate} />

      <main id="conteudo-principal">
        <section className="secao-cursos secao-cursos--catalogo" aria-labelledby="titulo-catalogo">
          <div className="secao-cursos__inner">
            <header className="secao-cabecalho">
              <div>
                <p className="secao-cabecalho__etiqueta">Catálogo de cursos ativos</p>
                <h1 className="secao-cabecalho__titulo" id="titulo-catalogo">
                  Escolha uma trilha e comece agora
                </h1>
              </div>
              <p className="secao-cabecalho__subtitulo">
                {status === "loading"
                  ? "Lendo os cursos publicados..."
                  : `${filtrados.length} ${filtrados.length === 1 ? "curso disponível" : "cursos disponíveis"}.`}
              </p>
            </header>

            <div className="catalogo-publico__filtros">
              <div aria-label="Filtrar por tipo de curso" className="abas-matriculas" role="group">
                {TIPOS_CATALOGO.map((item) => (
                  <button
                    aria-pressed={tipo === item.id}
                    className={`abas-matriculas__aba${tipo === item.id ? " abas-matriculas__aba--ativa" : ""}`}
                    key={item.id}
                    onClick={() => setTipo(item.id)}
                    type="button"
                  >
                    {item.rotulo} <span className="abas-matriculas__contagem">{contagem[item.id]}</span>
                  </button>
                ))}
              </div>
              <label className="visualmente-oculto" htmlFor="busca-catalogo-publico">Buscar curso</label>
              <div className="campo-busca">
                <TbSearch aria-hidden="true" className="campo-busca__icone" size={15} />
                <input
                  className="campo__entrada"
                  id="busca-catalogo-publico"
                  onChange={(evento) => setBusca(evento.target.value)}
                  placeholder="Pesquisar cursos"
                  type="search"
                  value={busca}
                />
              </div>
            </div>

            {erro ? <InlineMessage tone="error">{erro}</InlineMessage> : null}

            {status === "loading" ? (
              <ul aria-label="Carregando cursos" className="grade-cursos" role="list">
                {[1, 2, 3].map((indice) => (
                  <li key={indice}>
                    <div aria-hidden="true" className="cartao-curso cartao-curso--esqueleto" />
                  </li>
                ))}
              </ul>
            ) : filtrados.length > 0 ? (
              <ul aria-label="Cursos disponíveis" className="grade-cursos" role="list">
                {filtrados.map((curso) => (
                  <li key={curso.id}>
                    <CartaoCursoPublico curso={curso} onAbrirDetalhe={setCursoModal} onComprar={comprar} />
                  </li>
                ))}
              </ul>
            ) : !erro ? (
              <p className="texto-vazio">{TIPOS_CATALOGO.find((item) => item.id === tipo).vazio}</p>
            ) : null}
          </div>
        </section>
      </main>

      <ModalCursoPublico curso={cursoModal} onComprar={comprar} onFechar={() => setCursoModal(null)} />

      <RodapePublico onNavigate={onNavigate} />
    </>
  );
}
