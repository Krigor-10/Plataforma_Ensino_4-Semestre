import { renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";
import {
  INTERVALO_RECARGA_MS,
  MINIMO_ENTRE_RECARGAS_MS,
  pausarRecargaAutomatica,
  podeRecarregarAgora,
  usePausaRecarga,
  useRecargaAutomatica
} from "../recargaAutomatica.js";

// Pendencia 16 de 30/11: o aluno ve no app o que o professor mudou, sem
// fechar e abrir o app.
describe("useRecargaAutomatica (app)", () => {
  let ouvinte;
  const remover = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    ouvinte = null;
    remover.mockClear();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_evento, callback) => {
      ouvinte = callback;
      return { remove: remover };
    });
    Object.defineProperty(AppState, "currentState", { configurable: true, value: "active" });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test("recarrega a cada 1 minuto com o app na frente", async () => {
    const onRecarregar = jest.fn();
    await renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    jest.advanceTimersByTime(INTERVALO_RECARGA_MS - 1);
    expect(onRecarregar).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(onRecarregar).toHaveBeenCalledTimes(1);
  });

  test("recarrega ao voltar para o app, mas nao duas vezes seguidas", async () => {
    const onRecarregar = jest.fn();
    await renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    jest.advanceTimersByTime(MINIMO_ENTRE_RECARGAS_MS);
    ouvinte("active");
    ouvinte("active");
    expect(onRecarregar).toHaveBeenCalledTimes(1);
  });

  test("com o app em segundo plano o minuto nao recarrega", async () => {
    const onRecarregar = jest.fn();
    Object.defineProperty(AppState, "currentState", { configurable: true, value: "background" });
    await renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    jest.advanceTimersByTime(INTERVALO_RECARGA_MS * 2);
    expect(onRecarregar).not.toHaveBeenCalled();
  });

  test("com uma janela aberta nao recarrega; ao fechar volta a recarregar", async () => {
    const onRecarregar = jest.fn();
    const janela = await renderHook(({ visivel }) => usePausaRecarga(visivel), { initialProps: { visivel: true } });
    await renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    jest.advanceTimersByTime(INTERVALO_RECARGA_MS);
    expect(onRecarregar).not.toHaveBeenCalled();

    await janela.rerender({ visivel: false });
    jest.advanceTimersByTime(INTERVALO_RECARGA_MS);
    expect(onRecarregar).toHaveBeenCalledTimes(1);
  });

  test("inativo nao recarrega", async () => {
    const onRecarregar = jest.fn();
    await renderHook(() => useRecargaAutomatica({ ativo: false, onRecarregar }));

    jest.advanceTimersByTime(INTERVALO_RECARGA_MS * 3);
    ouvinte?.("active");
    expect(onRecarregar).not.toHaveBeenCalled();
  });
});

describe("podeRecarregarAgora (app)", () => {
  test("bloqueia com pausa e fora da frente", () => {
    expect(podeRecarregarAgora("active")).toBe(true);
    expect(podeRecarregarAgora("background")).toBe(false);
    const liberar = pausarRecargaAutomatica();
    expect(podeRecarregarAgora("active")).toBe(false);
    liberar();
    liberar();
    expect(podeRecarregarAgora("active")).toBe(true);
  });
});
