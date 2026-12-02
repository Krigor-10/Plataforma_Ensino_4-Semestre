import Insignia from "./Insignia.jsx";

/* Linha de curso dos Panoramas do professor e do coordenador (docs/
   dashboards, 01/12): nome + detalhe, barra "% concluíram" e selo da
   situação. A linha inteira abre o curso. `percentual` null = sem dado de
   desempenho (a barra some, o resto continua). */
export default function LinhaCursoPanorama({ detalhe, onAbrir, percentual, selo, titulo }) {
  const temPercentual = typeof percentual === "number";
  const pct = temPercentual ? Math.max(0, Math.min(100, Math.round(percentual))) : 0;

  return (
    <li>
      <button className="linha-curso-panorama" onClick={onAbrir} type="button">
        <span>
          <span className="linha-curso-panorama__nome">{titulo}</span>
          {detalhe ? <span className="linha-curso-panorama__sub">{detalhe}</span> : null}
        </span>
        <span className="linha-curso-panorama__progresso">
          {temPercentual ? (
            <>
              <span aria-hidden="true" className="linha-curso-panorama__barra">
                <span style={{ width: `${pct}%` }} />
              </span>
              <span className="linha-curso-panorama__pct">{pct}% concluíram</span>
            </>
          ) : null}
        </span>
        {selo ? <Insignia texto={selo.texto} variante={selo.variante} /> : <span />}
      </button>
    </li>
  );
}
