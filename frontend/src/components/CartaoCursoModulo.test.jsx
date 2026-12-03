import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import CartaoCursoModulo from "./CartaoCursoModulo.jsx";

const CURSO = { id: 1, titulo: "Curso Teste", descricao: "Descricao do curso", imagemUrl: "" };

// docs/historico/TelaConteudosAlunos/PROMPT-agente-tela-modulo-redundancias-e-icones.md,
// item 1: na variante media, o selo tinha que aparecer em um lugar so - sem
// kpis (Professor/Aluno) so no canto, com kpis (Coordenador/Admin, e agora
// Progresso do aluno) so na linha da barra, porque o canto e dos KPIs.
describe("CartaoCursoModulo - variante media, selo em um lugar so", () => {
  test("sem kpis, o selo aparece uma vez, no canto", () => {
    render(<CartaoCursoModulo curso={CURSO} percentual={50} selo="Curso em andamento" variante="medio" />);

    const selos = screen.getAllByText("Curso em andamento");
    expect(selos).toHaveLength(1);
    expect(selos[0]).toHaveClass("cartao-curso-modulo__selo");
  });

  test("com kpis, o selo aparece uma vez, na linha da barra", () => {
    render(
      <CartaoCursoModulo
        curso={CURSO}
        kpis={[{ id: "progresso", icone: null, rotulo: "Progresso", valor: "50%" }]}
        percentual={50}
        selo="🏆 Certificado emitido"
        variante="medio"
      />
    );

    const selos = screen.getAllByText("🏆 Certificado emitido");
    expect(selos).toHaveLength(1);
    expect(selos[0]).toHaveClass("cartao-curso-modulo__selo-inline");
  });
});

// docs/historico/TelaConteudosProfessor/PROMPT-agente-cabecalho-curso-5-telas.md, 1.1.
describe("CartaoCursoModulo - rotulo e seloElemento", () => {
  test("rotulo padrao e 'Curso' e pode ser trocado", () => {
    const { rerender } = render(<CartaoCursoModulo curso={CURSO} percentual={10} variante="medio" />);
    expect(screen.getByText("Curso")).toHaveClass("cartao-curso-modulo__rotulo");

    rerender(<CartaoCursoModulo curso={CURSO} percentual={10} rotulo="Avaliações do curso" variante="medio" />);
    expect(screen.getByText("Avaliações do curso")).toHaveClass("cartao-curso-modulo__rotulo");
  });

  test("seloElemento aparece no lugar do selo de texto, na linha da barra quando ha kpis", () => {
    render(
      <CartaoCursoModulo
        curso={CURSO}
        kpis={[{ id: "alunos", icone: null, rotulo: "Alunos", valor: 3 }]}
        percentual={10}
        selo="Texto que nao deve aparecer"
        seloElemento={<span>Selo pronto</span>}
        variante="medio"
      />
    );

    expect(screen.queryByText("Texto que nao deve aparecer")).not.toBeInTheDocument();
    expect(screen.getByText("Selo pronto").parentElement).toHaveClass("cartao-curso-modulo__selo-inline");
  });
});
