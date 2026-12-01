import { act, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import ImagemComZoom from "./ImagemComZoom.jsx";

// Pendencia 15 de 30/11: Ctrl + rodinha dava zoom na pagina toda (onWheel
// passivo). Agora o evento e cancelado e so a imagem muda; sem Ctrl, nada.
function rodar(area, { ctrlKey, deltaY }) {
  const evento = new WheelEvent("wheel", { bubbles: true, cancelable: true, ctrlKey, deltaY });
  act(() => {
    area.dispatchEvent(evento);
  });
  return evento;
}

describe("ImagemComZoom - Ctrl + rodinha", () => {
  test("com Ctrl cancela o zoom do navegador e muda so a imagem", () => {
    const { container } = render(<ImagemComZoom alt="Imagem" url="/x.png" />);
    const area = container.querySelector(".imagem-zoom__area");

    const evento = rodar(area, { ctrlKey: true, deltaY: -100 });
    expect(evento.defaultPrevented).toBe(true);
    expect(screen.getByText("125%")).toBeInTheDocument();

    rodar(area, { ctrlKey: true, deltaY: 100 });
    rodar(area, { ctrlKey: true, deltaY: 100 });
    expect(screen.getByText("75%")).toBeInTheDocument();
  });

  test("sem Ctrl deixa a rodinha rolar normalmente", () => {
    const { container } = render(<ImagemComZoom alt="Imagem" url="/x.png" />);
    const evento = rodar(container.querySelector(".imagem-zoom__area"), { ctrlKey: false, deltaY: -100 });

    expect(evento.defaultPrevented).toBe(false);
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});
