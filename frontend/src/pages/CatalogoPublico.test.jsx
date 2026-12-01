import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import CatalogoPublico from "./CatalogoPublico.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", async () => {
  const real = await vi.importActual("../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

const PUBLICADO = "2026-01-10T12:00:00";

function cursoGratuito(id, titulo = `Curso ${id}`) {
  // Pacote 7 (decisao D3): Gratuito so aparece no catalogo se publicado.
  return { id, titulo, descricao: "Descricao", ehGratuito: true, preco: 0, modeloCurso: 1, publicadoParaVendaEm: PUBLICADO };
}

// Docs/home-publica: a grade completa (e a contagem) saiu da Home e veio para
// /cursos, com filtro por tipo e busca (decisao de 01/12).
describe("CatalogoPublico (/cursos)", () => {
  test("com 1 curso mostra '1 curso disponível.'", async () => {
    apiRequest.mockResolvedValue([cursoGratuito(1)]);
    render(<CatalogoPublico hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("1 curso disponível.")).toBeInTheDocument());
  });

  test("com 3 cursos mostra '3 cursos disponíveis.'", async () => {
    apiRequest.mockResolvedValue([cursoGratuito(1), cursoGratuito(2), cursoGratuito(3)]);
    render(<CatalogoPublico hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("3 cursos disponíveis.")).toBeInTheDocument());
  });

  test("filtra por tipo e por busca sem acento", async () => {
    apiRequest.mockResolvedValue([
      cursoGratuito(1, "Introdução à IA"),
      { id: 2, titulo: "Java", descricao: "", ehGratuito: false, preco: 49.9, modeloCurso: 2, publicadoParaVendaEm: PUBLICADO },
      { id: 3, titulo: "Redes", descricao: "", ehGratuito: true, preco: 0, modeloCurso: 3 }
    ]);
    const usuario = userEvent.setup();
    render(<CatalogoPublico hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    await screen.findByText("3 cursos disponíveis.");
    await usuario.click(screen.getByRole("button", { name: /Com acompanhamento\s*1/ }));
    expect(screen.getByText("1 curso disponível.")).toBeInTheDocument();
    expect(screen.getByText("Redes")).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: /Todos/ }));
    await usuario.type(screen.getByLabelText("Buscar curso"), "introducao");
    expect(screen.getByText("Introdução à IA")).toBeInTheDocument();
    expect(screen.queryByText("Java")).not.toBeInTheDocument();
  });
});
