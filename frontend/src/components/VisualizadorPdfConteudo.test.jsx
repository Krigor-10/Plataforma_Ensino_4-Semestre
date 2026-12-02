import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, test, vi } from "vitest";
import VisualizadorPdfConteudo from "./VisualizadorPdfConteudo.jsx";

// react-pdf de verdade pede o worker do pdf.js; aqui o Document "carrega" na
// hora com 3 paginas e a Page mostra a escala recebida.
vi.mock("react-pdf", () => ({
  pdfjs: { GlobalWorkerOptions: {} },
  Document: function Document({ children, onLoadSuccess }) {
    useEffect(() => {
      onLoadSuccess({ numPages: 3 });
    }, [onLoadSuccess]);
    return <div>{children}</div>;
  },
  Page: ({ scale }) => <div data-testid="pagina-pdf" data-escala={scale} />
}));
vi.mock("react-pdf/dist/Page/AnnotationLayer.css", () => ({}));
vi.mock("react-pdf/dist/Page/TextLayer.css", () => ({}));

function rodar(elemento, opcoes) {
  const evento = createEvent.wheel(elemento, { cancelable: true, ...opcoes });
  fireEvent(elemento, evento);
  return evento;
}

// Pendencia 1 de 02/12: Ctrl + rodinha da zoom so no PDF (antes dava zoom na
// pagina inteira), igual a previa de imagem.
describe("VisualizadorPdfConteudo - Ctrl + rodinha", () => {
  test("com Ctrl muda o zoom do PDF e impede o zoom da página; sem Ctrl só rola", async () => {
    render(<VisualizadorPdfConteudo url="/uploads/material.pdf" />);
    const pagina = await screen.findByTestId("pagina-pdf");
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("Ctrl + rodinha para zoom")).toBeInTheDocument();

    const ampliar = rodar(pagina, { ctrlKey: true, deltaY: -100 });
    expect(ampliar.defaultPrevented).toBe(true);
    expect(screen.getByText("120%")).toBeInTheDocument();
    expect(screen.getByTestId("pagina-pdf")).toHaveAttribute("data-escala", "1.2");

    const reduzir = rodar(screen.getByTestId("pagina-pdf"), { ctrlKey: true, deltaY: 100 });
    expect(reduzir.defaultPrevented).toBe(true);
    expect(screen.getByText("100%")).toBeInTheDocument();

    const rolagem = rodar(screen.getByTestId("pagina-pdf"), { deltaY: 100 });
    expect(rolagem.defaultPrevented).toBe(false);
    expect(screen.getByText("100%")).toBeInTheDocument();
  });

  test("o zoom pela rodinha respeita os limites das lupas", async () => {
    render(<VisualizadorPdfConteudo url="/uploads/material.pdf" />);
    const pagina = await screen.findByTestId("pagina-pdf");
    for (let i = 0; i < 20; i += 1) rodar(pagina, { ctrlKey: true, deltaY: -100 });
    expect(screen.getByText("220%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ampliar zoom" })).toBeDisabled();
  });
});
