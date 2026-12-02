import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import CadastroScreen from "./CadastroScreen.jsx";
import { apiRequest } from "../lib/api.js";

vi.mock("../lib/api.js", () => ({
  apiRequest: vi.fn()
}));

// A busca de CEP real chama um servico externo; aqui nao interessa.
vi.mock("../hooks/useConsultaCep.js", () => ({
  useConsultaCep: () => ({ status: "idle", mensagem: "", consultarCep: vi.fn() })
}));

const CURSOS_MOCK = [
  { id: 1, titulo: "Curso Publico Um", descricao: "", preco: 0, ehGratuito: true },
  { id: 2, titulo: "Curso Publico Dois", descricao: "", preco: 199.9, ehGratuito: false },
  // Esse titulo esta na lista de ocultos do catalogo publico (appConfig.js).
  { id: 3, titulo: "Product Analytics para EdTech", descricao: "", preco: 0, ehGratuito: true }
];

describe("CadastroScreen", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test("curso oculto do catalogo publico nao aparece na lista do select", async () => {
    apiRequest.mockResolvedValueOnce(CURSOS_MOCK);
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId={null} />);

    const select = screen.getByLabelText("Curso desejado");
    await waitFor(() => expect(select).not.toBeDisabled());

    const rotulos = Array.from(select.options).map((opcao) => opcao.textContent);
    expect(rotulos).toContain("Curso Publico Um");
    expect(rotulos).toContain("Curso Publico Dois");
    expect(rotulos).not.toContain("Product Analytics para EdTech");
  });

  test("lista vazia apos filtro mostra aviso e nao quebra o formulario", async () => {
    apiRequest.mockResolvedValueOnce([CURSOS_MOCK[2]]); // so o curso oculto
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId={null} />);

    await waitFor(() => expect(screen.getByLabelText("Curso desejado")).toBeDisabled());
    expect(screen.getByText(/não há cursos disponíveis para inscrição/i)).toBeInTheDocument();
    // O restante do formulario continua utilizavel.
    expect(screen.getByLabelText("Nome completo")).toBeEnabled();
  });

  test("cursoId via prop pre-seleciona o select somente apos a lista carregar", async () => {
    apiRequest.mockResolvedValueOnce(CURSOS_MOCK);
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId="2" />);

    const select = screen.getByLabelText("Curso desejado");
    expect(select.value).toBe("");

    await waitFor(() => expect(select.value).toBe("2"));
  });

  test("cursoId invalido/fora do catalogo filtrado nao e pre-selecionado", async () => {
    apiRequest.mockResolvedValueOnce(CURSOS_MOCK);
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId="999" />);

    const select = screen.getByLabelText("Curso desejado");
    await waitFor(() => expect(select).not.toBeDisabled());

    expect(select.value).toBe("");
  });

  test("erro de carregamento do catalogo nao se mistura com erro de validacao do formulario", async () => {
    apiRequest.mockRejectedValueOnce(new Error("Falha ao carregar cursos"));
    const usuario = userEvent.setup();
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId={null} />);

    await waitFor(() => expect(screen.getByText("Falha ao carregar cursos")).toBeInTheDocument());

    await usuario.click(screen.getByRole("button", { name: "Próximo" }));

    expect(screen.getByText("Falha ao carregar cursos")).toBeInTheDocument();
    expect(screen.getAllByText("Preencha todos os campos desta etapa antes de continuar.").length).toBeGreaterThan(0);
  });

  // docs/termos (02/12/2026): caixa obrigatoria "Li e aceito os Termos de Uso
  // e a Politica de Privacidade" no fim do cadastro.
  async function preencherCadastroAteEndereco(usuario) {
    const select = screen.getByLabelText("Curso desejado");
    await waitFor(() => expect(select).not.toBeDisabled());
    await usuario.type(screen.getByLabelText("Nome completo"), "Aluna Nova");
    await usuario.type(screen.getByLabelText("E-mail"), "aluna@teste.local");
    await usuario.type(screen.getByLabelText("CPF"), "12345678901");
    await usuario.type(screen.getByLabelText("Telefone"), "11999990000");
    await usuario.selectOptions(select, "1");
    await usuario.type(screen.getByLabelText("Senha"), "Senha@123");
    await usuario.type(screen.getByLabelText("Confirmar senha"), "Senha@123");
    await usuario.click(screen.getByRole("button", { name: "Próximo" }));
    await usuario.type(screen.getByLabelText("CEP"), "01310100");
    await usuario.type(screen.getByLabelText("Rua"), "Avenida Paulista");
    await usuario.type(screen.getByLabelText("Número"), "1000");
    await usuario.type(screen.getByLabelText("Bairro"), "Bela Vista");
    await usuario.type(screen.getByLabelText("Cidade"), "São Paulo");
    await usuario.type(screen.getByLabelText("Estado"), "SP");
  }

  test("sem marcar o aceite dos termos, nao envia e mostra o erro na caixa", async () => {
    apiRequest.mockResolvedValueOnce(CURSOS_MOCK);
    const usuario = userEvent.setup();
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId={null} />);

    await preencherCadastroAteEndereco(usuario);
    const caixa = screen.getByRole("checkbox", { name: /Li e aceito os Termos de Uso e a Política de Privacidade/ });
    expect(caixa).not.toBeChecked();
    expect(screen.getByRole("link", { name: "Termos de Uso" })).toHaveAttribute("href", "/termos");
    expect(screen.getByRole("link", { name: "Política de Privacidade" })).toHaveAttribute("target", "_blank");

    await usuario.click(screen.getByRole("button", { name: "Concluir cadastro" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Para concluir o cadastro, aceite os Termos de Uso e a Política de Privacidade.");
    expect(caixa).toHaveAttribute("aria-invalid", "true");
    expect(apiRequest).toHaveBeenCalledTimes(1); // so o catalogo

    // Marcar depois do erro tira o aviso (sem sobrar mensagem solta).
    await usuario.click(caixa);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(/Para concluir o cadastro/)).not.toBeInTheDocument();
  });

  test("com o aceite marcado, envia aceitouTermos: true", async () => {
    apiRequest.mockResolvedValueOnce(CURSOS_MOCK).mockResolvedValueOnce({ mensagem: "Cadastro realizado com sucesso." });
    const usuario = userEvent.setup();
    render(<CadastroScreen isDemoMode={false} onNavigate={vi.fn()} cursoId={null} />);

    await preencherCadastroAteEndereco(usuario);
    await usuario.click(screen.getByRole("checkbox", { name: /Li e aceito/ }));
    await usuario.click(screen.getByRole("button", { name: "Concluir cadastro" }));

    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(2));
    const [rota, opcoes] = apiRequest.mock.calls[1];
    expect(rota).toBe("/Alunos/cadastro-completo");
    expect(JSON.parse(opcoes.body).aceitouTermos).toBe(true);
  });
});
