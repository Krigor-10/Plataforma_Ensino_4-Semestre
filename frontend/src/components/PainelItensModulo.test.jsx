import { render } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import PainelItensModulo from "./PainelItensModulo.jsx";

// Pendencia de 28/11 (docs/pendencias/quiz-vinculado-conector-antes-depois.png):
// com 2+ quizzes vinculados ao mesmo conteudo, o traco do vinculo e um so.
function linha(id, extras = {}) {
  return {
    id,
    tituloReal: id,
    tituloExibicao: id,
    descricao: "",
    corIcone: "tipo-texto",
    iconeTipo: null,
    dadosLinha: null,
    acao: null,
    menuItens: null,
    onAbrir: vi.fn(),
    ...extras
  };
}

function renderPainel(linhas) {
  return render(
    <PainelItensModulo
      linhas={linhas}
      mensagemVazia="Vazio"
      moduloIndice={0}
      moduloTitulo="Modulo 1"
      resumoModulo=""
      totalItens={linhas.length}
    />
  );
}

describe("PainelItensModulo - quiz vinculado", () => {
  test("o traco continua so ate o ultimo quiz do mesmo conteudo", () => {
    const aula = { id: 1, titulo: "Aula 1" };
    const { container } = renderPainel([
      linha("aula-1"),
      linha("quiz-a", { vinculadoA: aula }),
      linha("quiz-b", { vinculadoA: aula }),
      linha("quiz-c", { vinculadoA: { id: 2, titulo: "Aula 2" } }),
      linha("quiz-solto")
    ]);

    const itens = [...container.querySelectorAll(".painel-itens-modulo__item")];
    const continua = itens.map((item) => item.classList.contains("painel-itens-modulo__item--vinculado-continua"));

    // Só o 1º quiz da Aula 1 continua (tem outro da mesma aula abaixo);
    // o ultimo da Aula 1, o da Aula 2 e o solto nao.
    expect(continua).toEqual([false, true, false, false, false]);
    expect(itens[2]).toHaveClass("painel-itens-modulo__item--vinculado");
  });
});
