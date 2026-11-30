import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import AssistenteVisitante from "./AssistenteVisitante.jsx";
import { enviarMensagemVisitanteStream, obterDisponibilidadeAssistenteVisitante } from "../../lib/chatbotApi.js";

vi.mock("../../lib/chatbotApi.js", () => ({
  enviarMensagemVisitanteStream: vi.fn(),
  obterDisponibilidadeAssistenteVisitante: vi.fn()
}));

// Pendencia 14 de 30/11: assistente do visitante na Home, Entrar e Cadastro.
describe("AssistenteVisitante", () => {
  beforeEach(() => {
    sessionStorage.clear();
    obterDisponibilidadeAssistenteVisitante.mockResolvedValue(true);
    enviarMensagemVisitanteStream.mockImplementation(async (_dados, { onTexto, onAcoes, onFim }) => {
      onTexto("Hoje são grátis: **Introdução à IA**.");
      onAcoes([{ rota: "cadastro", rotulo: "Criar conta" }]);
      onFim({ semResposta: false });
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("nao aparece quando o Admin desligou o assistente da pagina inicial", async () => {
    obterDisponibilidadeAssistenteVisitante.mockResolvedValue(false);
    render(<AssistenteVisitante onNavigate={vi.fn()} />);

    await waitFor(() => expect(obterDisponibilidadeAssistenteVisitante).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Abrir Assistente CodeRyse" })).not.toBeInTheDocument();
  });

  test("abre com sugestoes, sem Meus chamados, e responde a uma sugestao", async () => {
    const usuario = userEvent.setup();
    render(<AssistenteVisitante onNavigate={vi.fn()} />);

    await usuario.click(await screen.findByRole("button", { name: "Abrir Assistente CodeRyse" }));
    expect(screen.queryByText("Meus chamados")).not.toBeInTheDocument();
    expect(screen.queryByText("Falar com o suporte")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Quais cursos são grátis?" }));

    expect(enviarMensagemVisitanteStream).toHaveBeenCalledWith(
      { texto: "Quais cursos são grátis?", historico: [] },
      expect.any(Object),
      expect.any(AbortSignal)
    );
    expect(await screen.findByText("Introdução à IA")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Como me inscrevo?" })).not.toBeInTheDocument();
  });

  test("acao Criar conta leva para o cadastro", async () => {
    const usuario = userEvent.setup();
    const onNavigate = vi.fn();
    render(<AssistenteVisitante onNavigate={onNavigate} />);

    await usuario.click(await screen.findByRole("button", { name: "Abrir Assistente CodeRyse" }));
    await usuario.type(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Como me inscrevo?{Enter}");
    await usuario.click(await screen.findByRole("button", { name: "Criar conta" }));

    expect(onNavigate).toHaveBeenCalledWith("/cadastro");
  });

  test("manda o historico da conversa e guarda a conversa na aba", async () => {
    const usuario = userEvent.setup();
    render(<AssistenteVisitante onNavigate={vi.fn()} />);

    await usuario.click(await screen.findByRole("button", { name: "Abrir Assistente CodeRyse" }));
    await usuario.type(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Primeira{Enter}");
    await screen.findByText("Introdução à IA");
    await usuario.type(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Segunda{Enter}");

    await waitFor(() => expect(enviarMensagemVisitanteStream).toHaveBeenCalledTimes(2));
    const segundaChamada = enviarMensagemVisitanteStream.mock.calls[1][0];
    expect(segundaChamada.historico).toEqual([
      { papel: "user", texto: "Primeira" },
      { papel: "assistant", texto: "Hoje são grátis: **Introdução à IA**." }
    ]);
    expect(sessionStorage.getItem("coderyse:assistente-visitante")).toContain("Primeira");
  });

  test("limite atingido mostra o aviso", async () => {
    enviarMensagemVisitanteStream.mockImplementation(async (_dados, { onErro }) => {
      onErro({ codigo: "limite_hora", mensagem: "Você atingiu o limite de perguntas por hora. Tente de novo mais tarde." });
    });
    const usuario = userEvent.setup();
    render(<AssistenteVisitante onNavigate={vi.fn()} />);

    await usuario.click(await screen.findByRole("button", { name: "Abrir Assistente CodeRyse" }));
    await usuario.type(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Oi{Enter}");

    expect(await screen.findByRole("alert")).toHaveTextContent("limite de perguntas por hora");
  });
});
