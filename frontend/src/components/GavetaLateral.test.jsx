import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import GavetaLateral from "./GavetaLateral.jsx";

// Gaveta lateral (pedido de 01/12): usada nas "Avaliações do curso" e no
// "Devolver ao professor".
describe("GavetaLateral", () => {
  test("formulário (fecharAoClicarFora=false): o fundo não fecha; X e Esc fecham", async () => {
    const usuario = userEvent.setup();
    const onFechar = vi.fn();
    render(
      <GavetaLateral aberto fecharAoClicarFora={false} onFechar={onFechar} rodape={<button type="button">Salvar</button>} titulo="Devolver curso">
        <label htmlFor="campo">Motivo</label>
        <textarea id="campo" />
      </GavetaLateral>
    );

    const gaveta = screen.getByRole("dialog", { name: "Devolver curso" });
    expect(gaveta).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();

    await usuario.click(document.querySelector(".gaveta-lateral__fundo"));
    expect(onFechar).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onFechar).toHaveBeenCalledTimes(1);

    await usuario.keyboard("{Escape}");
    expect(onFechar).toHaveBeenCalledTimes(2);
  });

  test("travarEsc deixa o Esc para a janela que está por cima", async () => {
    const onFechar = vi.fn();
    render(<GavetaLateral aberto onFechar={onFechar} titulo="Avaliações" travarEsc />);
    await userEvent.setup().keyboard("{Escape}");
    expect(onFechar).not.toHaveBeenCalled();
  });

  test("fechada não desenha nada", () => {
    render(<GavetaLateral aberto={false} onFechar={vi.fn()} titulo="Avaliações" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
