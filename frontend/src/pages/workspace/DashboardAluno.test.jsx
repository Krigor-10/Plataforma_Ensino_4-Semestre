import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { DashboardAluno } from "./DashboardAluno.jsx";

// Pendencia 10 (30/11): os KPIs sobem para logo abaixo do "Ola" e
// "Conteudos concluidos" vira "Itens concluidos" (conteudos + quizzes enviados).
const MATRICULAS = [
  { id: 1, cursoId: 10, curso: "Curso A", turma: "Turma online", status: "Aprovada", pagamentoStatus: "Pago" },
  { id: 2, cursoId: 20, curso: "Curso B", turma: "Turma online", status: "Aprovada", pagamentoStatus: "Pago" }
];

const PROGRESSOS = {
  conteudos: [
    { conteudoDidaticoId: 100, statusProgresso: 3 },
    { conteudoDidaticoId: 101, statusProgresso: 3 },
    { conteudoDidaticoId: 102, statusProgresso: 2 }
  ],
  modulos: [{ matriculaId: 1, moduloId: 1000, statusProgresso: 3, percentualConclusao: 100 }],
  cursos: [
    { matriculaId: 1, percentualConclusao: 50 },
    { matriculaId: 2, percentualConclusao: 0 }
  ]
};

const AVALIACOES = [
  { id: 1, cursoId: 10, tipoAvaliacao: 1, tentativasRealizadas: 1 },
  { id: 2, cursoId: 10, tipoAvaliacao: 1, tentativasRealizadas: 0 },
  // Prova (nao e quiz) e quiz de curso sem acesso nao contam.
  { id: 3, cursoId: 10, tipoAvaliacao: 2, tentativasRealizadas: 1 },
  { id: 4, cursoId: 99, tipoAvaliacao: 1, tentativasRealizadas: 1 }
];

function renderPainel() {
  return render(
    <DashboardAluno
      avaliacoes={AVALIACOES}
      conteudos={[]}
      matriculas={MATRICULAS}
      modulos={[]}
      onMudarSecao={vi.fn()}
      progressos={PROGRESSOS}
      usuario={{ nome: "Maria Silva" }}
    />
  );
}

describe("DashboardAluno - KPIs no topo", () => {
  test("mostra 'Itens concluidos' somando conteudos concluidos e quizzes enviados", () => {
    renderPainel();

    expect(screen.getByText("Itens concluídos")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdos concluídos")).not.toBeInTheDocument();
    // 2 conteudos concluidos + 1 quiz enviado de curso com acesso.
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  test("os KPIs vem antes da lista 'Meus cursos ativos'", () => {
    renderPainel();

    const kpis = screen.getByRole("region", { name: "Resumo de atividades" });
    const cursos = screen.getByRole("region", { name: /Meus cursos ativos/ });
    expect(kpis.compareDocumentPosition(cursos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
