import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  INTERVALO_RECARGA_MS,
  MINIMO_ENTRE_RECARGAS_MS,
  pausarRecargaAutomatica,
  podeRecarregarAgora,
  useRecargaAutomatica
} from "./useRecargaAutomatica.js";

// Pendencia 16 de 30/11: o aluno ve o que o professor mudou sem F5.
describe("useRecargaAutomatica", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  test("recarrega a cada 1 minuto com a aba visivel", () => {
    const onRecarregar = vi.fn();
    renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    vi.advanceTimersByTime(INTERVALO_RECARGA_MS - 1);
    expect(onRecarregar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onRecarregar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(INTERVALO_RECARGA_MS);
    expect(onRecarregar).toHaveBeenCalledTimes(2);
  });

  test("recarrega ao voltar para a janela, mas nao duas vezes seguidas", () => {
    const onRecarregar = vi.fn();
    renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    window.dispatchEvent(new Event("focus"));
    expect(onRecarregar).not.toHaveBeenCalled();

    vi.advanceTimersByTime(MINIMO_ENTRE_RECARGAS_MS);
    window.dispatchEvent(new Event("focus"));
    expect(onRecarregar).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event("focus"));
    expect(onRecarregar).toHaveBeenCalledTimes(1);
  });

  test("inativo nao recarrega", () => {
    const onRecarregar = vi.fn();
    renderHook(() => useRecargaAutomatica({ ativo: false, onRecarregar }));

    vi.advanceTimersByTime(INTERVALO_RECARGA_MS * 3);
    window.dispatchEvent(new Event("focus"));
    expect(onRecarregar).not.toHaveBeenCalled();
  });

  test("nao recarrega com janela aberta", () => {
    const onRecarregar = vi.fn();
    document.body.innerHTML = '<div role="dialog"></div>';
    renderHook(() => useRecargaAutomatica({ ativo: true, onRecarregar }));

    vi.advanceTimersByTime(INTERVALO_RECARGA_MS * 2);
    expect(onRecarregar).not.toHaveBeenCalled();
  });
});

describe("podeRecarregarAgora", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  test("libera sem nada aberto", () => {
    expect(podeRecarregarAgora()).toBe(true);
  });

  test("bloqueia com campo de formulario em foco", () => {
    document.body.innerHTML = '<input id="campo" />';
    document.getElementById("campo").focus();
    expect(podeRecarregarAgora()).toBe(false);
  });

  test("bloqueia enquanto uma tela pede pausa", () => {
    const liberar = pausarRecargaAutomatica();
    expect(podeRecarregarAgora()).toBe(false);
    liberar();
    liberar();
    expect(podeRecarregarAgora()).toBe(true);
  });
});
