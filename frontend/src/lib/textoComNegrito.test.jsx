import { describe, expect, test } from "vitest";
import { limparMarcadoresAssistente } from "./textoComNegrito.jsx";

// Os marcadores do modelo nao podem aparecer para quem le (30/11).
describe("limparMarcadoresAssistente", () => {
  test("tira acoes e sem_resposta do texto final", () => {
    expect(limparMarcadoresAssistente("Crie sua conta. [[ir:cadastro|Criar conta]] [[sem_resposta]]")).toBe("Crie sua conta.");
  });

  test("esconde marcador ainda pela metade durante o streaming", () => {
    expect(limparMarcadoresAssistente("Veja os cursos. [[ir:cur")).toBe("Veja os cursos.");
    expect(limparMarcadoresAssistente("Veja os cursos. [")).toBe("Veja os cursos.");
  });

  test("texto sem marcador fica igual", () => {
    expect(limparMarcadoresAssistente("Oi **voce**")).toBe("Oi **voce**");
  });
});
