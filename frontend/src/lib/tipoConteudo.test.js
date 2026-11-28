import { describe, expect, test } from "vitest";
import { COR_ICONE_QUIZ, corIconeTipoConteudo, sufixoTipoConteudo } from "./tipoConteudo.js";

// Pedido de 28/11: cor por tipo de conteudo (opcao B).
describe("tipoConteudo", () => {
  test("cada tipo tem a sua cor", () => {
    expect(corIconeTipoConteudo(1)).toBe("tipo-texto");
    expect(corIconeTipoConteudo("2")).toBe("tipo-pdf");
    expect(corIconeTipoConteudo(3)).toBe("tipo-video");
    expect(corIconeTipoConteudo(4)).toBe("tipo-link");
    expect(corIconeTipoConteudo(5)).toBe("tipo-imagem");
    expect(COR_ICONE_QUIZ).toBe("tipo-quiz");
  });

  test("tipo desconhecido cai em texto", () => {
    expect(sufixoTipoConteudo(undefined)).toBe("texto");
    expect(sufixoTipoConteudo(99)).toBe("texto");
  });
});
