import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import PainelModulosDesempenho from "./PainelModulosDesempenho.jsx";

// Pendencia 17 (30/11): Progresso do professor › curso no estilo do Progresso
// do aluno - abas, modulo em uma linha, itens com metrica da turma e selo so
// quando o item nao esta publicado.
const CURSO = {
  totalAlunos: 4,
  modulos: [
    {
      moduloId: 1,
      titulo: "Fundamentos",
      progressoMedio: 30,
      percentualConclusao: 25,
      desempenhoMedio: 0,
      totalMateriais: 1,
      materiais: [{ conteudoDidaticoId: 11, titulo: "Boas-vindas", tipoConteudo: 1, statusPublicacao: 2, alunosConcluiram: 1, percentualConclusao: 25 }],
      avaliacoes: [
        { avaliacaoId: 21, titulo: "Quiz publicado", tipoAvaliacao: 1, statusPublicacao: 2, totalParticipantes: 2, mediaNota: 0 },
        { avaliacaoId: 22, titulo: "Quiz em rascunho", tipoAvaliacao: 1, statusPublicacao: 1, totalParticipantes: 0, mediaNota: 0 }
      ]
    },
    { moduloId: 2, titulo: "Vazio", progressoMedio: 0, percentualConclusao: 0, desempenhoMedio: 0, totalMateriais: 0, materiais: [], avaliacoes: [] }
  ],
  avaliacoesSemModulo: [{ avaliacaoId: 31, titulo: "Prova final", tipoAvaliacao: 2, statusPublicacao: 2, totalParticipantes: 1, mediaNota: 10 }]
};

describe("PainelModulosDesempenho (Progresso do professor)", () => {
  test("mostra as abas e o modulo em uma linha com progresso e % que concluiram", () => {
    render(<PainelModulosDesempenho acoes={<button type="button">Exportar desempenho</button>} curso={CURSO} />);

    expect(screen.getByRole("tab", { name: /Módulos/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Avaliações do curso/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar desempenho" })).toBeInTheDocument();
    expect(screen.getByText("1 conteúdo · 2 quizzes")).toBeInTheDocument();
    expect(screen.getByText("25% concluíram")).toBeInTheDocument();
    // As avaliacoes do curso nao aparecem na aba Modulos.
    expect(screen.queryByText("Prova final")).not.toBeInTheDocument();
  });

  test("abrir o modulo mostra N de M alunos, quiz sem nota e selo so no rascunho", async () => {
    const usuario = userEvent.setup();
    render(<PainelModulosDesempenho curso={CURSO} />);

    await usuario.click(screen.getByRole("button", { name: /Fundamentos/ }));
    const lista = screen.getByRole("list", { name: "Itens de Fundamentos" });

    expect(within(lista).getByText(/1 de 4 alunos/)).toBeInTheDocument();
    expect(within(lista).getByText("2 responderam · sem nota")).toBeInTheDocument();
    expect(within(lista).getByText("Ninguém respondeu")).toBeInTheDocument();
    expect(within(lista).getByText("Rascunho")).toBeInTheDocument();
    expect(within(lista).queryByText("Publicado")).not.toBeInTheDocument();
  });

  test("a aba Avaliacoes do curso lista as avaliacoes sem modulo com participantes e media", async () => {
    const usuario = userEvent.setup();
    render(<PainelModulosDesempenho curso={CURSO} />);

    await usuario.click(screen.getByRole("tab", { name: /Avaliações do curso/ }));

    expect(screen.getByText("Prova final")).toBeInTheDocument();
    expect(screen.getByText(/1 participante · Média 10,0/)).toBeInTheDocument();
    expect(screen.queryByText("Fundamentos")).not.toBeInTheDocument();
  });

  test("sem avaliacoes do curso, nao mostra as abas", () => {
    render(<PainelModulosDesempenho curso={{ ...CURSO, avaliacoesSemModulo: [] }} />);

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByText("Fundamentos")).toBeInTheDocument();
  });
});
