import { TbCheck } from "react-icons/tb";
import { TEXTO_CAIXA_ACEITE_MENOR } from "../data/termos.js";

/* Caixa "Li e aceito os Termos de Uso e a Politica de Privacidade" (docs/
   termos, 02/12/2026): no fim do cadastro e na janela do primeiro acesso.
   Com `comLinks`, os nomes abrem /termos e /privacidade em outra aba, sem
   perder o que ja foi digitado. A frase do menor cobre o art. 14 da LGPD sem
   pedir campos novos (decisao do usuario). */
export default function CaixaAceiteTermos({ id, marcado, onAlterar, comErro = false, idErro, comLinks = true }) {
  const link = (rota, texto) =>
    comLinks ? (
      <a className="caixa-aceite__link" href={rota} rel="noopener noreferrer" target="_blank">
        {texto}
      </a>
    ) : (
      texto
    );

  return (
    <label className={`caixa-aceite${comErro ? " caixa-aceite--erro" : ""}${marcado ? " caixa-aceite--marcada" : ""}`} htmlFor={id}>
      <input
        aria-describedby={comErro && idErro ? idErro : undefined}
        aria-invalid={comErro ? "true" : undefined}
        checked={marcado}
        className="caixa-aceite__entrada"
        id={id}
        onChange={(evento) => onAlterar(evento.target.checked)}
        type="checkbox"
      />
      <span aria-hidden="true" className="caixa-aceite__marca">
        {marcado ? <TbCheck size={14} strokeWidth={3} /> : null}
      </span>
      <span className="caixa-aceite__texto">
        Li e aceito os {link("/termos", "Termos de Uso")} e a {link("/privacidade", "Política de Privacidade")}.
        <span className="caixa-aceite__menor">{TEXTO_CAIXA_ACEITE_MENOR}</span>
      </span>
    </label>
  );
}
