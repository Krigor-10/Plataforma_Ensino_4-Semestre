import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import GradeCursosProfessor from "./GradeCursosProfessor.jsx";
import { apiRequest } from "../lib/api.js";
import { abaProfessorDoCurso } from "../lib/situacaoCurso.js";

// Auditoria de 01/12 (itens 4 e 6): a grade do professor busca a situacao do
// coordenador por curso; por padrao, nada.
vi.mock("../lib/api.js", async () => {
  const real = await vi.importActual("../lib/api.js");
  return { ...real, apiRequest: vi.fn(() => Promise.resolve([])) };
});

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

// Auditoria de 01/12: estrela com a nota do encerramento em Encerrados e selo
// de devolvido/reaberto em Em andamento.
describe("GradeCursosProfessor - situacao do coordenador", () => {
  test("mostra a nota do encerramento em Encerrados e o selo de devolvido em Em andamento", async () => {
    apiRequest.mockResolvedValueOnce([
      { cursoId: 1, notaEncerramento: null, aviso: "Devolucao", avisoPerfilAutor: "Coordenador" },
      { cursoId: 3, notaEncerramento: 7.5, aviso: null }
    ]);
    const usuario = userEvent.setup();
    render(<GradeCursosProfessor comAbas cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    expect(await screen.findByText("Devolvido pelo coordenador")).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledWith("/Cursos/meus/situacao-coordenador");

    await usuario.click(screen.getByRole("tab", { name: /Encerrados/ }));
    expect(screen.getByText("nota do coordenador")).toBeInTheDocument();
    expect(screen.getByTitle("Nota do coordenador no encerramento do curso")).toHaveTextContent("7,5");
  });

  test("a grade do aluno (sem abas) nao busca a situacao do coordenador", () => {
    apiRequest.mockClear();
    render(<GradeCursosProfessor cursos={CURSOS} mensagemVazia="vazio" onSelecionar={vi.fn()} />);
    expect(apiRequest).not.toHaveBeenCalled();
  });
});

// Pedido de 01/12: as mesmas abas nas telas Avaliações e Progresso do aluno,
// com a regra da tela Cursos do aluno (Encerrados = certificado emitido e
// válido). A aba é guardada na mesma chave da tela Cursos do aluno.
describe("GradeCursosProfessor - abas do aluno", () => {
  const CURSOS_ALUNO = [
    { aba: "andamento", curso: { id: 11, titulo: "Cursando" }, resumo: "2 módulos", rodapeEsquerda: "" },
    { aba: "encerrados", curso: { id: 12, titulo: "Certificado" }, resumo: "3 módulos", rodapeEsquerda: "" }
  ];

  test("separa pelo `aba` de cada item, guarda a escolha e não busca dados do coordenador", async () => {
    apiRequest.mockClear();
    const usuario = userEvent.setup();
    render(<GradeCursosProfessor abasAluno cursos={CURSOS_ALUNO} mensagemVazia="vazio" onSelecionar={vi.fn()} />);

    const grade = () => within(screen.getByRole("list", { name: "Meus cursos" }));
    expect(screen.getByRole("tab", { name: /Em andamento\s*1/ })).toHaveAttribute("aria-selected", "true");
    expect(grade().getByText("Cursando")).toBeInTheDocument();
    expect(grade().queryByText("Certificado")).not.toBeInTheDocument();

    await usuario.click(screen.getByRole("tab", { name: /Encerrados\s*1/ }));
    expect(grade().getByText("Certificado")).toBeInTheDocument();
    expect(sessionStorage.getItem("coderyse:aba-cursos-aluno")).toBe("encerrados");
    expect(apiRequest).not.toHaveBeenCalled();
  });

  test("aba vazia do aluno explica onde aparecem os encerrados", async () => {
    sessionStorage.setItem("coderyse:aba-cursos-aluno", "encerrados");
    render(<GradeCursosProfessor abasAluno cursos={[CURSOS_ALUNO[0]]} mensagemVazia="vazio" onSelecionar={vi.fn()} />);
    expect(screen.getByText("Nenhum curso encerrado ainda. Os cursos com certificado emitido aparecem aqui.")).toBeInTheDocument();
  });
});
