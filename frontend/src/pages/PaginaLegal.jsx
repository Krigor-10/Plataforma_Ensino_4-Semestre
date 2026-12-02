import GlobalHeader from "../components/GlobalHeader.jsx";
import RodapePublico from "../components/RodapePublico.jsx";
import TextoComNegrito from "../components/TextoComNegrito.jsx";
import { POLITICA_DE_PRIVACIDADE, TERMOS_DE_USO, VERSAO_TERMOS, VIGENTE_DESDE } from "../data/termos.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

const DOCUMENTOS = [TERMOS_DE_USO, POLITICA_DE_PRIVACIDADE];

function Bloco({ bloco }) {
  if (bloco.tipo === "lista") {
    return (
      <ul className="pagina-legal__lista">
        {bloco.itens.map((item) => (
          <li key={item}>
            <TextoComNegrito texto={item} />
          </li>
        ))}
      </ul>
    );
  }

  if (bloco.tipo === "aviso") {
    return (
      <p className="pagina-legal__aviso" role="note">
        <span aria-hidden="true">⚠</span>
        <span>
          <TextoComNegrito texto={bloco.texto} />
        </span>
      </p>
    );
  }

  if (bloco.tipo === "tabela") {
    return (
      <div className="pagina-legal__tabela-rolagem">
        <table className="pagina-legal__tabela">
          <thead>
            <tr>
              {bloco.cabecalho.map((coluna) => (
                <th key={coluna} scope="col">
                  {coluna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bloco.linhas.map((linha) => (
              <tr key={linha[0]}>
                {linha.map((celula, indice) => (indice === 0 ? <th key={indice} scope="row">{celula}</th> : <td key={indice}>{celula}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <p>
      <TextoComNegrito texto={bloco.texto} />
    </p>
  );
}

/* Paginas publicas /termos e /privacidade (docs/termos, aprovadas em
   02/12/2026). O texto vem de shared/termos.js, o mesmo que a janela de
   aceite do site e a tela do app usam. As abas trocam de pagina. */
export default function PaginaLegal({ documento = "termos", hasSession, isDemoMode, onNavigate }) {
  const atual = documento === "privacidade" ? POLITICA_DE_PRIVACIDADE : TERMOS_DE_USO;
  useDocumentTitle(`${atual.titulo} | CodeRyse Academy`);

  function irPara(evento, rota) {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0) {
      return;
    }
    evento.preventDefault();
    onNavigate(rota);
  }

  function rolarAte(evento, id) {
    evento.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      <a href="#conteudo-principal" className="pular-para-conteudo">
        Pular para o conteúdo
      </a>

      <GlobalHeader hasSession={hasSession} isDemoMode={isDemoMode} onNavigate={onNavigate} />

      <main id="conteudo-principal" className="pagina-legal">
        <nav aria-label="Trilha" className="pagina-legal__trilha">
          <a href="/" onClick={(evento) => irPara(evento, "/")}>
            Início
          </a>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">{atual.titulo}</span>
        </nav>

        <h1 className="pagina-legal__titulo">{atual.titulo}</h1>
        <p className="pagina-legal__meta">
          <span className="pagina-legal__versao">Versão {VERSAO_TERMOS}</span>
          <span>Vigente a partir de {VIGENTE_DESDE}</span>
        </p>

        <nav aria-label="Documentos" className="pagina-legal__abas">
          {DOCUMENTOS.map((doc) => (
            <a
              aria-current={doc === atual ? "page" : undefined}
              className={`pagina-legal__aba${doc === atual ? " pagina-legal__aba--ativa" : ""}`}
              href={doc.rota}
              key={doc.rota}
              onClick={(evento) => irPara(evento, doc.rota)}
            >
              {doc.titulo}
            </a>
          ))}
        </nav>

        <div className="pagina-legal__grade">
          <nav aria-label="Nesta página" className="pagina-legal__indice">
            <p className="pagina-legal__indice-titulo">Nesta página</p>
            <ol>
              {atual.secoes.map((secao) => (
                <li key={secao.id}>
                  <a href={`#${secao.id}`} onClick={(evento) => rolarAte(evento, secao.id)}>
                    {secao.titulo}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="pagina-legal__texto">
            {atual.introducao ? <p className="pagina-legal__introducao">{atual.introducao}</p> : null}
            {atual.secoes.map((secao) => (
              <section aria-labelledby={`${secao.id}-titulo`} className="pagina-legal__secao" id={secao.id} key={secao.id}>
                <h2 id={`${secao.id}-titulo`}>{secao.titulo}</h2>
                {secao.blocos.map((bloco, indice) => (
                  <Bloco bloco={bloco} key={indice} />
                ))}
              </section>
            ))}
          </article>
        </div>
      </main>

      <RodapePublico onNavigate={onNavigate} />
    </div>
  );
}
