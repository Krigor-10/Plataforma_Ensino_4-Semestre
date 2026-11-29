import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import BlocoAvaliacaoCoordenador from "./BlocoAvaliacaoCoordenador.jsx";
import { ToastProvider } from "../hooks/useToast.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", async () => {
  const real = await vi.importActual("../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

// Item 1 da auditoria de 28/11 (decisoes de 29/11): professor e Admin veem a
// avaliacao com a nota; so o autor edita.
const DEVOLUCAO = {
  id: 2,
  cursoId: 10,
  momento: "Devolucao",
  autorNome: "Coordenação Teste",
  nota: 6,
  pontosPositivos: null,
  pontosMelhoria: "Mais exercícios.",
  observacoes: null,
  motivoDevolucao: "Ajustar a aula 1.",
  criadoEm: "2026-11-29T10:00:00",
  atualizadoEm: null,
  podeEditar: false
};
const ENCERRAMENTO_ANTIGO = { ...DEVOLUCAO, id: 1, momento: "Encerramento", nota: 9, motivoDevolucao: null, pontosPositivos: "Ótimo." };

function renderBloco(props = {}) {
  return render(
    <ToastProvider>
      <BlocoAvaliacaoCoordenador cursoId={10} onSessionExpired={vi.fn()} {...props} />
    </ToastProvider>
  );
}

describe("BlocoAvaliacaoCoordenador", () => {
  afterEach(() => vi.clearAllMocks());

  test("sem avaliacao nao mostra nada", async () => {
    apiRequest.mockResolvedValue([]);
    const { container } = renderBloco();
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/Cursos/10/feedbacks"));
    expect(container).toBeEmptyDOMElement();
  });

  test("mostra a mais nova com nota, motivo e textos; anteriores escondidas", async () => {
    apiRequest.mockResolvedValue([DEVOLUCAO, ENCERRAMENTO_ANTIGO]);
    renderBloco();

    expect(await screen.findByText("Ajustar a aula 1.")).toBeInTheDocument();
    expect(screen.getByText("Na devolução")).toBeInTheDocument();
    expect(screen.getByText("6,0")).toBeInTheDocument();
    expect(screen.getByText("Mais exercícios.")).toBeInTheDocument();
    expect(screen.queryByText("Ótimo.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Ver anteriores \(1\)/ }));
    expect(screen.getByText("Ótimo.")).toBeInTheDocument();
    expect(screen.getByText("9,0")).toBeInTheDocument();
  });

  test("autor edita: envia PUT e recarrega", async () => {
    apiRequest.mockImplementation((url, opcoes) => {
      if (opcoes?.method === "PUT") return Promise.resolve({});
      return Promise.resolve([{ ...DEVOLUCAO, podeEditar: true }]);
    });
    renderBloco();

    await userEvent.click(await screen.findByRole("button", { name: /Editar/ }));
    const nota = screen.getByLabelText(/Nota do curso/);
    await userEvent.clear(nota);
    await userEvent.type(nota, "7");
    await userEvent.click(screen.getByRole("button", { name: /Salvar avaliação/ }));

    await waitFor(() =>
      expect(apiRequest).toHaveBeenCalledWith("/Cursos/10/feedbacks/2", expect.objectContaining({ method: "PUT" }))
    );
    const corpo = JSON.parse(apiRequest.mock.calls.find(([, opcoes]) => opcoes?.method === "PUT")[1].body);
    expect(corpo).toEqual({
      nota: 7,
      pontosPositivos: null,
      pontosMelhoria: "Mais exercícios.",
      observacoes: null,
      motivoDevolucao: "Ajustar a aula 1."
    });
  });
});
