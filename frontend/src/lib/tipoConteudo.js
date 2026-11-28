/* Cor por TIPO de conteudo (pedido de 28/11, opcao B, imagem em docs/
   cores-tipos-conteudo/cores-tipos-proposta.png): antes todo icone de item
   era verde (ou roxo); agora a cor diz o tipo - Texto azul, PDF laranja,
   Video rosa, Link externo cinza-azulado, Imagem ciano e Quiz roxo. O verde
   fica so para estado (concluido/publicado), que continua no texto da linha.
   As cores ficam em --cor-tipo-* (base.css). */

const SUFIXO_POR_TIPO = {
  1: "texto",
  2: "pdf",
  3: "video",
  4: "link",
  5: "imagem"
};

// Sufixo para classes como painel-itens-modulo__icone--tipo-pdf.
export function sufixoTipoConteudo(tipoConteudo) {
  return SUFIXO_POR_TIPO[Number(tipoConteudo)] || "texto";
}

// Valor de `corIcone` do PainelItensModulo para um conteudo.
export function corIconeTipoConteudo(tipoConteudo) {
  return `tipo-${sufixoTipoConteudo(tipoConteudo)}`;
}

export const COR_ICONE_QUIZ = "tipo-quiz";
