import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { DashboardAluno } from "./DashboardAluno.jsx";

// Pendencia 10 (30/11): os KPIs sobem para logo abaixo do "Ola" e
// "Conteudos concluidos" vira "Itens concluidos" (conteudos + quizzes enviados).
// 01/12: os cartoes mostram tambem o total ("3 de 6").
const MATRICULAS = [
  { id: 1, cursoId: 10, curso: "Curso A", turma: "Turma online", status: "Aprovada", pagamentoStatus: "Pago" },
  { id: 2, cursoId: 20, curso: "Curso B", turma: "Turma online", status: "Aprovada", pagamentoStatus: "Pago" }
];

// Conteudos publicados dos cursos com acesso (o que a API do aluno devolve).
const CONTEUDOS = [
  { id: 100, cursoId: 10, moduloId: 1000 },
  { id: 101, cursoId: 10, moduloId: 1000 },
  { id: 102, cursoId: 20, moduloId: 2000 },
  { id: 103, cursoId: 20, moduloId: 2000 }
];

const MODULOS = [
  { id: 1000, cursoId: 10, titulo: "Módulo 1" },
  { id: 1001, cursoId: 10, titulo: "Módulo 2" },
  { id: 2000, cursoId: 20, titulo: "Módulo 1" }
];

const PROGRESSOS = {
  conteudos: [
    { conteudoDidaticoId: 100, statusProgresso: 3 },
    { conteudoDidaticoId: 101, statusProgresso: 3 },
    { conteudoDidaticoId: 102, statusProgresso: 2 },
    // Concluido, mas o conteudo nao esta mais na lista (arquivado): nao conta.
    { conteudoDidaticoId: 999, statusProgresso: 3 }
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
      conteudos={CONTEUDOS}
      matriculas={MATRICULAS}
      modulos={MODULOS}
      onMudarSecao={vi.fn()}
      progressos={PROGRESSOS}
      usuario={{ nome: "Maria Silva" }}
    />
  );
}

describe("DashboardAluno - KPIs no topo", () => {
  test("'Itens concluidos' soma conteudos concluidos e quizzes enviados, com o total", () => {
    renderPainel();

    expect(screen.getByText("Itens concluídos")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdos concluídos")).not.toBeInTheDocument();
    // 2 conteudos concluidos + 1 quiz enviado, de 4 conteudos + 2 quizzes.
    expect(screen.getByRole("article", { name: "Itens concluídos: 3 de 6" })).toBeInTheDocument();
  });

  test("modulos e cursos tambem mostram o total", () => {
    renderPainel();

    expect(screen.getByRole("article", { name: "Módulos concluídos: 1 de 3" })).toBeInTheDocument();
    // Curso A a 50% esta em andamento; Curso B a 0% ainda nao.
    expect(screen.getByRole("article", { name: "Cursos em andamento: 1 de 2" })).toBeInTheDocument();
  });

  test("os KPIs vem antes da lista 'Meus cursos ativos'", () => {
    renderPainel();

    const kpis = screen.getByRole("region", { name: "Resumo de atividades" });
    const cursos = screen.getByRole("region", { name: /Meus cursos ativos/ });
    expect(kpis.compareDocumentPosition(cursos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
