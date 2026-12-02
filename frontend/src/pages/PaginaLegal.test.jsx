import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import PaginaLegal from "./PaginaLegal.jsx";
import { readRoute } from "../lib/router.js";

// docs/termos (02/12/2026): paginas publicas /termos e /privacidade.
describe("PaginaLegal", () => {
  test("rotas publicas /termos e /privacidade", () => {
    expect(readRoute("/termos")).toEqual({ kind: "termos" });
    expect(readRoute("/privacidade")).toEqual({ kind: "privacidade" });
  });

  test("Termos de Uso: versao, indice das 10 secoes e aviso de pagamento simulado", () => {
    render(<PaginaLegal documento="termos" hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Termos de Uso" })).toBeInTheDocument();
    expect(screen.getByText("Versão 1.0")).toBeInTheDocument();
    const indice = screen.getByRole("navigation", { name: "Nesta página" });
    expect(indice.querySelectorAll("li")).toHaveLength(10);
    expect(screen.getByRole("note")).toHaveTextContent("Ambiente de demonstração");
    expect(screen.getByRole("link", { name: "Termos de Uso", current: "page" })).toBeInTheDocument();
  });

  test("Politica de Privacidade: tabela de dados e aba que troca de pagina", async () => {
    const onNavigate = vi.fn();
    const usuario = userEvent.setup();
    render(<PaginaLegal documento="privacidade" hasSession={false} isDemoMode={false} onNavigate={onNavigate} />);

    expect(screen.getByRole("heading", { level: 1, name: "Política de Privacidade" })).toBeInTheDocument();
    expect(screen.getByRole("table")).toHaveTextContent("Endereço (CEP, rua, número, bairro, cidade e estado)");
    expect(screen.getByText(/apagadas automaticamente após/)).toBeInTheDocument();

    await usuario.click(screen.getByRole("link", { name: "Termos de Uso" }));
    expect(onNavigate).toHaveBeenCalledWith("/termos");
  });
});
