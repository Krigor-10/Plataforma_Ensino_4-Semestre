import { COR_TIPO_QUIZ, corTipoConteudo, visualTipoConteudo, VISUAL_TIPO_QUIZ } from "../tipoConteudo.js";

// Mesmas cores do site (29/11): Texto azul, PDF laranja, Video rosa, Link
// cinza-azulado, Imagem ciano e Quiz roxo.
describe("tipoConteudo", () => {
  test("cada tipo tem a cor do site; tipo desconhecido cai no Texto", () => {
    expect(corTipoConteudo(1)).toBe("#3b82f6");
    expect(corTipoConteudo("2")).toBe("#f97316");
    expect(corTipoConteudo(3)).toBe("#ec4899");
    expect(corTipoConteudo(4)).toBe("#94a3b8");
    expect(corTipoConteudo(5)).toBe("#06b6d4");
    expect(corTipoConteudo(99)).toBe("#3b82f6");
    expect(COR_TIPO_QUIZ).toBe("#7b2ff7");
  });

  test("quadrado cheio na cor do tipo com icone branco", () => {
    expect(visualTipoConteudo(2)).toEqual({
      gradiente: ["rgba(249, 115, 22, 0.92)", "rgba(249, 115, 22, 0.72)"],
      corBorda: "rgba(249, 115, 22, 0.55)",
      corIcone: "#ffffff"
    });
    expect(VISUAL_TIPO_QUIZ.gradiente[0]).toBe("rgba(123, 47, 247, 0.92)");
  });
});
