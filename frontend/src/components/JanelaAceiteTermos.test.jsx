import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import JanelaAceiteTermos from "./JanelaAceiteTermos.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", () => {
  class ApiError extends Error {
    constructor(mensagem, status) {
      super(mensagem);
      this.status = status;
    }
  }
  return { ApiError, apiRequest: vi.fn() };
});

// docs/termos (02/12/2026): janela obrigatoria do primeiro acesso.
describe("JanelaAceiteTermos", () => {
  afterEach(() => vi.clearAllMocks());

  function abrir() {
    const props = { onAceito: vi.fn(), onSair: vi.fn(), onSessionExpired: vi.fn() };
    render(<JanelaAceiteTermos {...props} />);
    return props;
  }

  test("sem X e sem Esc; Aceitar so libera com a caixa marcada", async () => {
    const usuario = userEvent.setup();
    const { onSair } = abrir();

    expect(screen.getByRole("dialog", { name: "Termos de Uso e Política de Privacidade" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /fechar/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Termos de Uso/ })).toHaveAttribute("href", "/termos");
    expect(screen.getByRole("link", { name: /Política de Privacidade/ })).toHaveAttribute("target", "_blank");

    const aceitar = screen.getByRole("button", { name: "Aceitar e continuar" });
    expect(aceitar).toBeDisabled();

    await usuario.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await usuario.click(screen.getByRole("checkbox", { name: /Li e aceito/ }));
    expect(aceitar).toBeEnabled();

    await usuario.click(screen.getByRole("button", { name: "Sair" }));
    expect(onSair).toHaveBeenCalledTimes(1);
  });

  test("aceitar grava no servidor e avisa quem abriu", async () => {
    apiRequest.mockResolvedValueOnce({ termosPendentes: false, termosVersaoVigente: "1.0" });
    const usuario = userEvent.setup();
    const { onAceito } = abrir();

    await usuario.click(screen.getByRole("checkbox", { name: /Li e aceito/ }));
    await usuario.click(screen.getByRole("button", { name: "Aceitar e continuar" }));

    await waitFor(() => expect(onAceito).toHaveBeenCalledWith({ termosPendentes: false, termosVersaoVigente: "1.0" }));
    expect(apiRequest).toHaveBeenCalledWith("/Auth/aceitar-termos", { method: "POST" });
  });

  test("se o servidor falhar, mostra o erro e deixa tentar de novo", async () => {
    apiRequest.mockRejectedValueOnce(new Error("Servidor indisponível"));
    const usuario = userEvent.setup();
    const { onAceito } = abrir();

    await usuario.click(screen.getByRole("checkbox", { name: /Li e aceito/ }));
    await usuario.click(screen.getByRole("button", { name: "Aceitar e continuar" }));

    expect(await screen.findByText("Servidor indisponível")).toBeInTheDocument();
    expect(onAceito).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Aceitar e continuar" })).toBeEnabled();
  });
});
