import { afterEach, describe, expect, test, vi } from "vitest";
import { navigate, rotaAnterior } from "./router.js";

// Pendencia 2 de 02/12: o "Voltar" da grade de Cursos volta para a tela de
// onde a pessoa veio, entao a navegacao guarda a rota anterior.
describe("rotaAnterior", () => {
  afterEach(() => {
    sessionStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  test("guarda a tela de onde saiu; replace e a mesma rota nao mudam", () => {
    const setRoute = vi.fn();
    window.scrollTo = vi.fn();
    window.history.replaceState(null, "", "/app/chamados");

    navigate("/app/cursos", setRoute);
    expect(rotaAnterior()).toBe("/app/chamados");

    navigate("/app/cursos", setRoute);
    expect(rotaAnterior()).toBe("/app/chamados");

    navigate("/app/cursos/10", setRoute, { replace: true });
    expect(rotaAnterior()).toBe("/app/chamados");
  });
});
