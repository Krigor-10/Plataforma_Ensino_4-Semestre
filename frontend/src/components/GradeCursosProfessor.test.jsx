import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import GradeCursosProfessor from "./GradeCursosProfessor.jsx";
import { abaProfessorDoCurso } from "../lib/situacaoCurso.js";

// Pendencia 13 de 30/11: abas "Em andamento | Encerrados" nas telas do
// professor; so o que esta em montagem fica em "Em andamento".
const CURSOS = [
  { curso: { id: 1, titulo: "Montando", situacao: "EmAndamento" }, resumo: "r1", rodapeEsquerda: "e1" },
  { curso: { id: 2, titulo: "Aguardando", situacao: "AguardandoCoordenador" }, resumo: "r2", rodapeEsquerda: "e2" },
  { curso: { id: 3, titulo: "Fechado", situacao: "Encerrado" }, resumo: "r3", rodapeEsquerda: "e3" },
  { curso: { id: 4, titulo: "Vendendo", situacao: "AVenda" }, resumo: "r4", rodapeEsquerda: "e4" }
];

function titulosNaGrade() {
  return within(screen.getByRole("list", { name: "Cursos do professor" }))
    .getAllByRole("button")
    .map((botao) => within(botao).getByText(/./, { selector: "strong" }).textContent);
}

afterEach(() => {
  sessionStorage.clear();
});

describe("abaProfessorDoCurso", () => {
  test("so em montagem fica em andamento; o resto vai para encerrados", () => {
    expect(abaProfessorDoCurso({ situacao: "EmAndamento" })).toBe("andamento");
    for (const situacao of ["AguardandoCoordenador", "Encerrado", "ProntoParaPublicar", "AVenda", "NoCatalogo", "ForaDeVenda"]) {
      expect(abaProfessorDoCurso({ situacao })).toBe("encerrados");
    }
  });

  test("sem o campo situacao, calcula pelas datas (curso devolvido volta a andamento)", () => {
    expect(abaProfessorDoCurso({ modeloCurso: 3 })).toBe("andamento");
    expect(abaProfessorDoCurso({ modeloCurso: 3, concluidoPeloProfessorEm: "2026-11-30" })).toBe("encerrados");
  });
});

describe("GradeCursosProfessor com abas", () => {
  test("abre em Em andamento, com a contagem de cada aba", () => {
    render(<GradeCursosProfessor comAbas cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    expect(screen.getByRole("tab", { name: /Em andamento\s*1/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Encerrados\s*3/ })).toHaveAttribute("aria-selected", "false");
    expect(titulosNaGrade()).toEqual(["Montando"]);
  });

  test("Encerrados mostra concluidos, encerrados e a venda, e a aba fica guardada", async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(<GradeCursosProfessor comAbas cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    await usuario.click(screen.getByRole("tab", { name: /Encerrados/ }));
    expect(titulosNaGrade()).toEqual(["Aguardando", "Fechado", "Vendendo"]);

    unmount();
    render(<GradeCursosProfessor comAbas cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);
    expect(screen.getByRole("tab", { name: /Encerrados/ })).toHaveAttribute("aria-selected", "true");
  });

  test("aba sem cursos mostra aviso proprio", async () => {
    const usuario = userEvent.setup();
    render(<GradeCursosProfessor comAbas cursos={[CURSOS[0]]} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    await usuario.click(screen.getByRole("tab", { name: /Encerrados/ }));
    expect(screen.getByText("Nenhum curso encerrado.")).toBeInTheDocument();
  });

  test("sem comAbas (grade do aluno) mostra todos e nenhuma aba", () => {
    render(<GradeCursosProfessor cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(titulosNaGrade()).toEqual(["Montando", "Aguardando", "Fechado", "Vendendo"]);
  });

  test("sem nenhum curso mostra a mensagem da tela, sem abas", () => {
    render(<GradeCursosProfessor comAbas cursos={[]} mensagemVazia="Você ainda não está vinculado a nenhum curso." onSelecionar={vi.fn()} />);

    expect(screen.getByText("Você ainda não está vinculado a nenhum curso.")).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });
});

// Pendencia 6 de 30/11: "Pesquisar cursos" a direita do titulo; a busca vale
// antes das abas (as contagens acompanham) e ignora acento e maiusculas.
describe("GradeCursosProfessor com busca", () => {
  const COM_ACENTO = [
    ...CURSOS,
    { curso: { id: 5, titulo: "Introdução à Programação", situacao: "EmAndamento" }, resumo: "r5", rodapeEsquerda: "e5" }
  ];

  test("filtra pelo titulo sem acento e as contagens das abas acompanham", () => {
    render(<GradeCursosProfessor busca="INTRODUCAO" comAbas cursos={COM_ACENTO} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    expect(titulosNaGrade()).toEqual(["Introdução à Programação"]);
    expect(screen.getByRole("tab", { name: /Em andamento\s*1/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Encerrados\s*0/ })).toBeInTheDocument();
  });

  test("sem resultado na aba, avisa o que foi buscado", () => {
    render(<GradeCursosProfessor busca="Vendendo" comAbas cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    expect(screen.getByText('Nenhum curso em andamento encontrado para "Vendendo".')).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Encerrados\s*1/ })).toBeInTheDocument();
  });
});
