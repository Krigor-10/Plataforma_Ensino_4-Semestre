/**
 * Divide o texto em negrito markdown (**assim**) sem precisar de lib de
 * markdown - a base de conhecimento/prompt do assistente usa só esse
 * recurso (e quebras de linha, já preservadas via white-space: pre-wrap).
 */
export function renderizarTextoComNegrito(texto) {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((parte, indice) =>
    parte.startsWith("**") && parte.endsWith("**")
      ? <strong key={indice}>{parte.slice(2, -2)}</strong>
      : <span key={indice}>{parte}</span>
  );
}

/**
 * Tira do texto os marcadores que o modelo escreve para o servidor
 * ([[ir:rota|rotulo]] e [[sem_resposta]]) - inclusive um marcador ainda pela
 * metade no fim, enquanto a resposta chega aos poucos (streaming). Os botoes
 * das acoes chegam separados, no evento "acoes".
 */
export function limparMarcadoresAssistente(texto) {
  return String(texto || "")
    .replace(/\[\[ir:[^\]]*\]\]/g, "")
    .replace(/\[\[sem_resposta\]\]/g, "")
    .replace(/\[\[[^\]]*\]?$/, "")
    .replace(/\[$/, "")
    .trimEnd();
}
