import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DashboardCoordenador } from "./DashboardCoordenador.jsx";
import { DashboardProfessor } from "./DashboardProfessor.jsx";
import { apiRequest } from "../../lib/api.js";

vi.mock("../../lib/api.js", async () => {
  const real = await vi.importActual("../../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

// recharts mede o contêiner; no jsdom ele fica com 0px e só gera avisos.
vi.mock("../../components/GraficoTaxaAdesao.jsx", () => ({ default: () => null }));

afterEach(() => {
  vi.clearAllMocks();
});

// Docs/dashboards (proposta aprovada em 01/12).
describe("DashboardProfessor", () => {
  test("mostra curso devolvido, avaliação e itens em rascunho no topo; KPIs úteis", async () => {
    apiRequest.mockImplementation((url) => {
      if (url === "/Cursos/meus/situacao-coordenador") {
        return Promise.resolve([{ cursoId: 1, aviso: "Devolucao", avisoMotivo: "Faltou o quiz do Módulo 3", avisoPerfilAutor: "Coordenador" }]);
      }
      if (url === "/Cursos/desempenho") {
        return Promise.resolve([{ cursoId: 1, totalAlunos: 2, alunosAtivos: 2, percentualConclusao: 50 }]);
      }
      return Promise.resolve([]);
    });
    const onNavigate = vi.fn();

    render(
      <DashboardProfessor
        avaliacoes={[
          { id: 10, titulo: "Avaliação Web", cursoId: 1, cursoTitulo: "Desenvolvimento Web", tipoAvaliacao: 2, statusPublicacao: 1, totalQuestoes: 3 },
          { id: 11, titulo: "Quiz 1", cursoId: 1, tipoAvaliacao: 1, statusPublicacao: 1 }
        ]}
        conteudos={[{ id: 20, cursoId: 1, statusPublicacao: 1 }]}
        cursos={[{ id: 1, titulo: "Desenvolvimento Web", situacao: "EmAndamento" }]}
        modulos={[{ id: 30, cursoId: 1 }]}
        onMudarSecao={vi.fn()}
        onNavigate={onNavigate}
        usuario={{ nome: "Heitor Henrique" }}
      />
    );

    expect(await screen.findByText("Desenvolvimento Web foi devolvido para ajustes")).toBeInTheDocument();
    expect(screen.getByText("Avaliação Web está em rascunho")).toBeInTheDocument();
    expect(screen.getByText("2 conteúdos e quizzes em rascunho")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Itens em rascunho: 3" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Alunos ativos: 2" })).toBeInTheDocument();
    expect(screen.queryByText("Nota máxima média")).not.toBeInTheDocument();
    expect(screen.getByText("Gerencie seus cursos, avaliações e conteúdos didáticos.")).toBeInTheDocument();
    expect(screen.getByText("Devolvido")).toBeInTheDocument();
    expect(await screen.findByText("50% concluíram")).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: /Abrir curso/ }));
    expect(onNavigate).toHaveBeenCalledWith("/app/conteudos/1");
  });

  test("sem pendências mostra 'Tudo em dia'", async () => {
    apiRequest.mockResolvedValue([]);
    render(<DashboardProfessor cursos={[]} onMudarSecao={vi.fn()} onNavigate={vi.fn()} usuario={{ nome: "Ana" }} />);
    expect(await screen.findByText("Tudo em dia: nada precisa de você agora.")).toBeInTheDocument();
  });
});

describe("DashboardCoordenador", () => {
  test("curso concluído pelo professor aparece para revisar; gráfico fala em inscritos", async () => {
    apiRequest.mockResolvedValue([]);
    const onAbrirCurso = vi.fn();

    render(
      <DashboardCoordenador
        chamadosAbertos={[{ id: 4, assunto: 1, cursoTitulo: "Python", criadoEm: "2026-12-01T09:00:00Z" }]}
        cursos={[
          { id: 1, titulo: "Python", coordenadorId: 9, situacao: "AguardandoCoordenador" },
          { id: 2, titulo: "Redes e Infraestrutura", coordenadorId: 9, situacao: "EmAndamento" }
        ]}
        matriculas={[{ id: 1, alunoId: 50, cursoId: 1, status: "Aprovada" }]}
        onAbrirCurso={onAbrirCurso}
        onMudarSecao={vi.fn()}
        onNavigate={vi.fn()}
        professores={[{ id: 3, nome: "Heitor" }]}
        turmas={[{ id: 1, cursoId: 1, professorId: 3 }]}
        usuario={{ id: 9, nome: "Nicolas" }}
      />
    );

    expect(screen.getByText("Python foi concluído pelo professor")).toBeInTheDocument();
    expect(screen.getByText("1 chamado aberto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aguardando sua revisão: 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Alunos inscritos: 1" })).toBeInTheDocument();
    expect(screen.getByText("Alunos inscritos por curso")).toBeInTheDocument();
    expect(screen.queryByText("Alunos aprovados por curso")).not.toBeInTheDocument();
    expect(screen.getByText("Aguardando você")).toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: /Revisar/ }));
    expect(onAbrirCurso).toHaveBeenCalledWith(1);
  });
});
