// Cor por TIPO de conteudo - mesmas cores do site (frontend/src/lib/
// tipoConteudo.js e --cor-tipo-* em base.css, opcao B de 28/11): Texto azul,
// PDF laranja, Video rosa, Link cinza-azulado, Imagem ciano e Quiz roxo.
// Aplicado no app em 29/11 (antes todo material era verde e o quiz roxo
// claro). O estado "concluido" fica no selinho de check verde no canto.

const COR_POR_TIPO = {
  1: "#3b82f6",
  2: "#f97316",
  3: "#ec4899",
  4: "#94a3b8",
  5: "#06b6d4"
};

export const COR_TIPO_QUIZ = "#7b2ff7";

function hexParaRgba(hex, alfa) {
  const valor = hex.replace("#", "");
  const r = parseInt(valor.slice(0, 2), 16);
  const g = parseInt(valor.slice(2, 4), 16);
  const b = parseInt(valor.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alfa})`;
}

// Quadrado cheio na cor do tipo, icone branco (igual ao site).
function montarVisual(cor) {
  return {
    gradiente: [hexParaRgba(cor, 0.92), hexParaRgba(cor, 0.72)],
    corBorda: hexParaRgba(cor, 0.55),
    corIcone: "#ffffff"
  };
}

export function corTipoConteudo(tipoConteudo) {
  return COR_POR_TIPO[Number(tipoConteudo)] || COR_POR_TIPO[1];
}

export function visualTipoConteudo(tipoConteudo) {
  return montarVisual(corTipoConteudo(tipoConteudo));
}

export const VISUAL_TIPO_QUIZ = montarVisual(COR_TIPO_QUIZ);
