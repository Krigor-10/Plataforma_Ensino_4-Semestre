import { dividirNegrito } from "../data/termos.js";

/* Texto dos Termos/Politica (shared/termos.js): **negrito** vira <strong>. */
export default function TextoComNegrito({ texto }) {
  return dividirNegrito(texto).map((pedaco, indice) =>
    pedaco.negrito ? <strong key={indice}>{pedaco.texto}</strong> : <span key={indice}>{pedaco.texto}</span>
  );
}
