import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { CartaoCursoMatricula } from "./SecaoMatriculas.jsx";

// Pedido de 01/12: na aba Encerrados do aluno (certificado emitido), o botao
// vira "Revisar curso" e a capa ganha o selo "Certificado".
const CURSO = { id: 7, titulo: "Python", descricao: "", imagemUrl: "" };

function renderCartao(props) {
  return render(
    <ul>
      <CartaoCursoMatricula compacto curso={CURSO} matricula={{ status: "Aprovada", progresso: 100 }} {...props} />
    </ul>
  );
}

describe("CartaoCursoMatricula - curso encerrado do aluno", () => {
  test("concluido: selo Certificado e botao Revisar curso", async () => {
    const onEntrarNoCurso = vi.fn();
    renderCartao({ concluido: true, onEntrarNoCurso });

    expect(screen.getByText("Certificado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Continuar curso/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Revisar curso/ }));
    expect(onEntrarNoCurso).toHaveBeenCalled();
  });

  test("em andamento: sem selo e com Continuar curso", () => {
    renderCartao({ onEntrarNoCurso: vi.fn() });

    expect(screen.queryByText("Certificado")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continuar curso/ })).toBeInTheDocument();
  });
});
