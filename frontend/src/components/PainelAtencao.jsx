import Botao from "./Botao.jsx";

/* "Precisa da sua atenção" (docs/historico/dashboards, proposta aprovada em 01/12):
   bloco do topo dos Panoramas de Admin, Coordenador e Professor com o que a
   pessoa tem para resolver. Cada item: { id, tom, icone, titulo, detalhe,
   acao: { rotulo, onClick, variante? } }. tom = "aviso" | "erro" | "info" |
   "marca" (cor do quadradinho do ícone). Sem itens, mostra "tudo em dia". */
// `total` (opcional): número real de pendências quando a lista resume várias
// numa linha ("Mais 16 cursos..."); sem ele, conta as linhas.
export default function PainelAtencao({ itens = [], carregando = false, total: totalInformado }) {
  const total = itens.length > 0 ? totalInformado ?? itens.length : 0;

  return (
    <section aria-labelledby="titulo-painel-atencao" className="painel-secao painel-atencao">
      <header className="painel-secao__cabecalho">
        <h2 className="painel-secao__titulo" id="titulo-painel-atencao">
          Precisa da sua atenção
          {total > 0 ? (
            <span aria-label={`${total} ${total === 1 ? "item" : "itens"}`} className="painel-atencao__contagem">
              {total}
            </span>
          ) : null}
        </h2>
      </header>
      <div className="painel-secao__conteudo">
        {total > 0 ? (
          <ul className="painel-atencao__lista" role="list">
            {itens.map((item) => (
              <li className="painel-atencao__item" key={item.id}>
                <span aria-hidden="true" className={`painel-atencao__icone painel-atencao__icone--${item.tom || "info"}`}>
                  {item.icone}
                </span>
                <div className="painel-atencao__texto">
                  <strong className="painel-atencao__titulo">{item.titulo}</strong>
                  {item.detalhe ? <span className="painel-atencao__detalhe">{item.detalhe}</span> : null}
                </div>
                {item.acao ? (
                  <Botao onClick={item.acao.onClick} tamanho="pequeno" variante={item.acao.variante || "secundario"}>
                    {item.acao.rotulo} ›
                  </Botao>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="painel-atencao__vazio">{carregando ? "Conferindo pendências..." : "Tudo em dia: nada precisa de você agora."}</p>
        )}
      </div>
    </section>
  );
}
