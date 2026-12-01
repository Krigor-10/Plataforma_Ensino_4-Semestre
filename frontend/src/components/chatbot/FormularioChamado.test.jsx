import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import FormularioChamado from "./FormularioChamado.jsx";
import { apiRequest } from "../../lib/api.js";
import { abrirChamado } from "../../lib/chamadosApi.js";

vi.mock("../../lib/chamadosApi.js", () => ({
  abrirChamado: vi.fn()
}));

vi.mock("../../lib/api.js", () => ({
  apiRequest: vi.fn()
}));

const CONTEXTO_SEM_CURSO = { tela: "dashboard", cursoId: null, cursoTitulo: null };

// 30/11: o aluno escolhe o assunto, e o assunto decide quem responde. So
// "Aula, conteudo ou avaliacao" pede o curso (vai pro coordenador dele).
function mockCursosDoAluno() {
  apiRequest.mockImplementation((caminho) => {
    if (caminho.startsWith("/Matriculas/aluno/")) {
      return Promise.resolve([
        { id: 1, cursoId: 10, status: 1 },
        { id: 2, cursoId: 20, status: 0 },
        { id: 3, cursoId: 30, status: 3 }
      ]);
    }
    return Promise.resolve([
      { id: 10, titulo: "Desenvolvimento Web" },
      { id: 20, titulo: "Python" },
      { id: 30, titulo: "Cancelado" }
    ]);
  });
}

async function escolher(usuario, rotuloCampo, opcao) {
  await usuario.click(screen.getByLabelText(rotuloCampo));
  await usuario.click(await screen.findByRole("option", { name: opcao }));
}

function renderFormulario(props = {}) {
  return render(
    <FormularioChamado
      contexto={CONTEXTO_SEM_CURSO}
      conversaId={null}
      textoInicial=""
      usuarioId={1}
      onCancelar={vi.fn()}
      onCriado={vi.fn()}
      {...props}
    />
  );
}

describe("FormularioChamado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("pre-preenche o texto e so libera o envio depois de escolher o assunto", async () => {
    renderFormulario({ textoInicial: "Como faço pra tirar meu certificado?" });

    expect(screen.getByLabelText("Descreva sua dúvida ou problema")).toHaveValue("Como faço pra tirar meu certificado?");
    expect(screen.getByRole("button", { name: "Abrir chamado" })).toBeDisabled();

    await escolher(userEvent.setup(), "Assunto *", "Certificado");
    expect(screen.getByRole("button", { name: "Abrir chamado" })).toBeEnabled();
    expect(screen.getByText("Quem responde é a administração da plataforma.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Curso *")).not.toBeInTheDocument();
  });

  test("assunto de pagamento vai sem curso, mesmo aberto de dentro de um curso", async () => {
    abrirChamado.mockResolvedValue({ id: 99, resumo: "Problema com pagamento" });
    const onCriado = vi.fn();
    renderFormulario({ contexto: { tela: "conteudos", cursoId: 10 }, conversaId: 7, textoInicial: "Minha compra nao foi aprovada", onCriado });
    const usuario = userEvent.setup();

    await escolher(usuario, "Assunto *", "Pagamento ou compra");
    await usuario.click(screen.getByRole("button", { name: "Abrir chamado" }));

    await waitFor(() =>
      expect(abrirChamado).toHaveBeenCalledWith({ texto: "Minha compra nao foi aprovada", assunto: 2, cursoId: null, conversaId: 7 })
    );
    expect(onCriado).toHaveBeenCalledWith({ id: 99, resumo: "Problema com pagamento" });
  });

  test("assunto de curso lista so os cursos inscritos e ja marca o curso do contexto", async () => {
    mockCursosDoAluno();
    abrirChamado.mockResolvedValue({ id: 5 });
    renderFormulario({ contexto: { tela: "conteudos", cursoId: 10 }, textoInicial: "Nao consigo refazer a avaliacao" });
    const usuario = userEvent.setup();

    await escolher(usuario, "Assunto *", "Aula, conteúdo ou avaliação");
    await waitFor(() => expect(screen.getByLabelText("Curso *")).toHaveTextContent("Desenvolvimento Web"));
    expect(screen.getByText("Quem responde é a coordenação do curso.")).toBeInTheDocument();

    await usuario.click(screen.getByLabelText("Curso *"));
    expect(screen.getAllByRole("option").map((opcao) => opcao.textContent)).toEqual(["Desenvolvimento Web", "Python"]);
    await usuario.click(screen.getByRole("option", { name: "Python" }));

    await usuario.click(screen.getByRole("button", { name: "Abrir chamado" }));
    await waitFor(() =>
      expect(abrirChamado).toHaveBeenCalledWith({ texto: "Nao consigo refazer a avaliacao", assunto: 1, cursoId: 20, conversaId: null })
    );
  });

  test("falha ao abrir mostra a mensagem do servidor e mantem o formulario", async () => {
    abrirChamado.mockRejectedValue(new Error("Escolha um curso em que você está inscrito."));
    renderFormulario({ textoInicial: "Duvida qualquer" });
    const usuario = userEvent.setup();

    await escolher(usuario, "Assunto *", "Conta e acesso");
    await usuario.click(screen.getByRole("button", { name: "Abrir chamado" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Escolha um curso em que você está inscrito.");
    expect(screen.getByLabelText("Descreva sua dúvida ou problema")).toHaveValue("Duvida qualquer");
  });

  test("Voltar chama onCancelar", async () => {
    const onCancelar = vi.fn();
    renderFormulario({ onCancelar });

    await userEvent.setup().click(screen.getByRole("button", { name: "Voltar" }));
    expect(onCancelar).toHaveBeenCalled();
  });
});
