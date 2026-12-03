import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import FaixaAcoesCurso from "./FaixaAcoesCurso.jsx";

// docs/historico/TelaConteudosProfessor/PROMPT-agente-cabecalho-curso-5-telas.md, 1.2.
describe("FaixaAcoesCurso", () => {
  test("sem dica e sem botoes nao desenha nada", () => {
    const { container } = render(<FaixaAcoesCurso>{null}{false}</FaixaAcoesCurso>);
    expect(container).toBeEmptyDOMElement();
  });

  test("com dica e botao, mostra os dois", () => {
    render(
      <FaixaAcoesCurso dica="Próximo passo: publique o curso.">
        <button type="button">Publicar</button>
      </FaixaAcoesCurso>
    );

    expect(screen.getByText("Próximo passo: publique o curso.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publicar" })).toBeInTheDocument();
  });

  test("so com botoes, alinha a direita (sem dica)", () => {
    const { container } = render(
      <FaixaAcoesCurso>
        <button type="button">Exportar</button>
      </FaixaAcoesCurso>
    );

    expect(container.firstChild).toHaveClass("faixa-acoes-curso--sem-dica");
    expect(container.querySelector(".faixa-acoes-curso__dica")).toBeNull();
  });

  test("so com dica, sem botoes", () => {
    const { container } = render(<FaixaAcoesCurso dica="Edição travada." />);
    expect(screen.getByText("Edição travada.")).toBeInTheDocument();
    expect(container.querySelector(".faixa-acoes-curso__botoes")).toBeNull();
  });
});
