import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import PublicHome from "./PublicHome.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", async () => {
  const real = await vi.importActual("../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

const PUBLICADO = "2026-01-10T12:00:00";

function cursoPago(id, extras = {}) {
  return { id, titulo: `Curso ${id}`, descricao: "Descricao", ehGratuito: false, preco: 29.9, modeloCurso: 2, publicadoParaVendaEm: PUBLICADO, ...extras };
}

// Docs/home-publica (11/11 e 01/12): vitrine com os destacados pelo Admin,
// completando com os mais novos ate 6, filtro por tipo e link para /cursos.
// A contagem "N cursos disponiveis" saiu da Home junto com a grade completa
// (os testes dela foram para CatalogoPublico.test.jsx).
describe("PublicHome - vitrine de destaques", () => {
  test("mostra primeiro o curso destacado e nao usa cursos ficticios", async () => {
    apiRequest.mockResolvedValue([cursoPago(1, { titulo: "Destacado", emDestaque: true, destaqueEm: "2026-11-30T10:00:00Z" }), cursoPago(2)]);
    render(<PublicHome hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    const lista = await screen.findByRole("list", { name: "Cursos em destaque" });
    expect(lista.textContent.indexOf("Destacado")).toBeLessThan(lista.textContent.indexOf("Curso 2"));
    expect(screen.queryByText("Programação Aplicada")).not.toBeInTheDocument();
  });

  test("filtro por tipo troca os cursos da vitrine", async () => {
    apiRequest.mockResolvedValue([
      cursoPago(1, { titulo: "Pago" }),
      cursoPago(2, { titulo: "Livre", ehGratuito: true, preco: 0, modeloCurso: 1 })
    ]);
    const usuario = userEvent.setup();
    render(<PublicHome hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    await screen.findByText("Pago");
    await usuario.click(screen.getByRole("button", { name: /Grátis\s*1/ }));
    await waitFor(() => expect(screen.queryByText("Pago")).not.toBeInTheDocument());
    expect(screen.getByText("Livre")).toBeInTheDocument();
  });

  test("Ver catálogo completo leva para /cursos e os diferenciais novos aparecem", async () => {
    apiRequest.mockResolvedValue([cursoPago(1)]);
    const onNavigate = vi.fn();
    render(<PublicHome hasSession={false} isDemoMode={false} onNavigate={onNavigate} />);

    await screen.findByText("Curso 1");
    await userEvent.setup().click(screen.getByRole("button", { name: /Ver catálogo completo/ }));
    expect(onNavigate).toHaveBeenCalledWith("/cursos");
    expect(screen.getByText("Quizzes com IA")).toBeInTheDocument();
    expect(screen.getByText("Certificado verificável")).toBeInTheDocument();
  });

  test("erro ao carregar mostra a mensagem e mantem o botao do catalogo", async () => {
    apiRequest.mockRejectedValue(new Error("Falha de rede"));
    render(<PublicHome hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    expect(await screen.findByText("Falha de rede")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ver catálogo completo/ })).toBeInTheDocument();
  });
});
