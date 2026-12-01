import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import AvisoCursoDevolvido from "./AvisoCursoDevolvido.jsx";

// Auditoria de 01/12 (item 6): aviso dentro do curso do professor.
describe("AvisoCursoDevolvido", () => {
  test("devolucao do coordenador com motivo", () => {
    render(<AvisoCursoDevolvido momento="Devolucao" motivo="Refazer o modulo 2." perfilAutor="Coordenador" />);

    expect(screen.getByText("DEVOLVIDO PELO COORDENADOR")).toBeInTheDocument();
    expect(screen.getByText(/O coordenador devolveu este curso e solicitou ajustes/)).toBeInTheDocument();
    expect(screen.getByText("Refazer o modulo 2.")).toBeInTheDocument();
  });

  test("reabertura sem motivo e devolucao do Admin", () => {
    const { rerender } = render(<AvisoCursoDevolvido momento="Reabertura" motivo={null} perfilAutor="Coordenador" />);
    expect(screen.getByText("REABERTO PELO COORDENADOR")).toBeInTheDocument();
    expect(screen.queryByText(/Motivo:/)).not.toBeInTheDocument();

    rerender(<AvisoCursoDevolvido momento="Devolucao" motivo={null} perfilAutor="Admin" />);
    expect(screen.getByText("DEVOLVIDO PELO ADMIN")).toBeInTheDocument();
  });
});
