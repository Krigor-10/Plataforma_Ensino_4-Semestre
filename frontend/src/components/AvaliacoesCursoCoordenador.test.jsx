import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import AvaliacoesCursoCoordenador from "./AvaliacoesCursoCoordenador.jsx";
import { ToastProvider } from "../hooks/useToast.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", async () => {
  const real = await vi.importActual("../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

// Item 18 das pendencias (30/11): botao "Avaliacoes" + painel a direita
// (01/12: gaveta lateral);
// Encerramento = Aprovada, Devolucao = Devolvido; editar guarda versao.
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
  podeEditar: false,
  versoes: []
};
const ENCERRAMENTO_ANTIGO = {
  ...DEVOLUCAO,
  id: 1,
  momento: "Encerramento",
  nota: 9,
  motivoDevolucao: null,
  pontosPositivos: "Ótimo.",
  criadoEm: "2026-11-20T10:00:00"
};

function renderPainel(props = {}) {
  return render(
    <ToastProvider>
      <AvaliacoesCursoCoordenador
        cursoId={10}
        cursoTitulo="Python"
        feedbacks={[DEVOLUCAO, ENCERRAMENTO_ANTIGO]}
        onSessionExpired={vi.fn()}
        {...props}
      />
    </ToastProvider>
  );
}

describe("AvaliacoesCursoCoordenador", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.clearAllMocks());

  test("sem avaliacao nao mostra nada", () => {
    const { container } = renderPainel({ feedbacks: [] });
    expect(container).toBeEmptyDOMElement();
  });

  test("botao mostra a contagem, a media e destaca a devolucao nova ate abrir", async () => {
    renderPainel();

    const botao = screen.getByRole("button", { name: /Avaliações/ });
    expect(within(botao).getByText("2")).toBeInTheDocument();
    expect(screen.getByText("7,5")).toBeInTheDocument();
    expect(botao).toHaveClass("avaliacoes-curso__botao--novo");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(botao);
    expect(botao).not.toHaveClass("avaliacoes-curso__botao--novo");
  });

  test("painel mostra a mais recente em destaque e o historico com as situacoes", async () => {
    renderPainel();
    await userEvent.click(screen.getByRole("button", { name: /Avaliações/ }));

    const painel = screen.getByRole("dialog", { name: "Avaliações do curso" });
    expect(within(painel).getByText("Avaliação mais recente")).toBeInTheDocument();
    expect(within(painel).getByText("Ajustar a aula 1.")).toBeInTheDocument();
    expect(within(painel).getByText("Mais exercícios.")).toBeInTheDocument();
    expect(within(painel).getByText("2 registros")).toBeInTheDocument();
    expect(within(painel).getAllByText("Devolvido").length).toBeGreaterThan(0);
    expect(within(painel).getAllByText("Aprovada").length).toBeGreaterThan(0);
    expect(within(painel).queryByRole("button", { name: /Editar/ })).not.toBeInTheDocument();

    // Clicar no historico leva aquela avaliacao para o destaque.
    await userEvent.click(within(painel).getByRole("button", { name: /Avaliação 01/ }));
    expect(within(painel).getByText("Ótimo.")).toBeInTheDocument();
  });

  test("mostra as versoes anteriores de uma avaliacao editada", async () => {
    const editada = {
      ...DEVOLUCAO,
      atualizadoEm: "2026-11-29T12:00:00",
      versoes: [
        {
          id: 5,
          nota: 4,
          pontosPositivos: null,
          pontosMelhoria: "Texto antigo.",
          observacoes: null,
          motivoDevolucao: "Motivo antigo.",
          validaDesde: "2026-11-29T10:00:00",
          substituidaEm: "2026-11-29T12:00:00"
        }
      ]
    };
    renderPainel({ feedbacks: [editada] });
    await userEvent.click(screen.getByRole("button", { name: /Avaliações/ }));

    await userEvent.click(screen.getByRole("button", { name: /Ver versões anteriores \(1\)/ }));
    const versoes = screen.getByRole("list", { name: "Versões anteriores" });
    expect(within(versoes).getByText("Texto antigo.")).toBeInTheDocument();
    expect(within(versoes).getByText("Motivo: Motivo antigo.")).toBeInTheDocument();
  });

  test("autor edita: envia PUT e avisa o pai para recarregar", async () => {
    apiRequest.mockResolvedValue({});
    const onAtualizado = vi.fn();
    renderPainel({ feedbacks: [{ ...DEVOLUCAO, podeEditar: true }], onAtualizado });
    await userEvent.click(screen.getByRole("button", { name: /Avaliações/ }));

    await userEvent.click(screen.getByRole("button", { name: /Editar/ }));
    const nota = screen.getByLabelText(/Nota do curso/);
    await userEvent.clear(nota);
    await userEvent.type(nota, "7");
    await userEvent.click(screen.getByRole("button", { name: /Salvar avaliação/ }));

    await waitFor(() =>
      expect(apiRequest).toHaveBeenCalledWith("/Cursos/10/feedbacks/2", expect.objectContaining({ method: "PUT" }))
    );
    const corpo = JSON.parse(apiRequest.mock.calls[0][1].body);
    expect(corpo).toEqual({
      nota: 7,
      pontosPositivos: null,
      pontosMelhoria: "Mais exercícios.",
      observacoes: null,
      motivoDevolucao: "Ajustar a aula 1."
    });
    await waitFor(() => expect(onAtualizado).toHaveBeenCalled());
  });
  // 01/12: o painel virou gaveta lateral (portal no <body>), com fundo
  // escurecido, Esc, trava a rolagem da pagina e devolve o foco ao botao.
  test("gaveta: abre no body, fecha pelo fundo e pelo Esc, trava a rolagem e devolve o foco", async () => {
    const usuario = userEvent.setup();
    const { container } = renderPainel();
    const botao = screen.getByRole("button", { name: /Avaliações/ });

    await usuario.click(botao);
    const gaveta = screen.getByRole("dialog", { name: "Avaliações do curso" });
    expect(gaveta).toHaveAttribute("aria-modal", "true");
    expect(container.contains(gaveta)).toBe(false);
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("button", { name: "Fechar avaliações" })).toHaveFocus();

    await usuario.click(document.querySelector(".gaveta-lateral__fundo"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe("");
    expect(botao).toHaveFocus();

    await usuario.click(botao);
    expect(screen.getByRole("dialog", { name: "Avaliações do curso" })).toBeInTheDocument();
    await usuario.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
