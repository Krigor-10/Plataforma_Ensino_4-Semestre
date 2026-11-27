import { describe, expect, test } from "vitest";
import { obterSeloCursoAluno } from "./SecoesAluno.jsx";

// Teste dos perfis de 27/11: certificado revogado pelo Admin aparecia como
// "Certificado emitido" na tela do curso do aluno.
describe("obterSeloCursoAluno", () => {
  test("emitido mostra o trofeu; revogado volta a Concluido", () => {
    expect(obterSeloCursoAluno({ certificadoEmitidoEm: "2026-11-20", progresso: 100 })).toBe("🏆 Certificado emitido");
    expect(
      obterSeloCursoAluno({ certificadoEmitidoEm: "2026-11-20", certificadoRevogadoEm: "2026-11-27", progresso: 100 })
    ).toBe("Concluído");
    expect(obterSeloCursoAluno({ progresso: 40 })).toBe("Curso em andamento");
  });
});
