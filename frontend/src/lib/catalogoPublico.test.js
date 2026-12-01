import { describe, expect, test } from "vitest";
import { selecionarDestaques, tipoNoCatalogo } from "./catalogoPublico.js";

const PUBLICADO = "2026-01-10T12:00:00";
const pago = (id, extras = {}) => ({ id, titulo: `C${id}`, ehGratuito: false, preco: 10, modeloCurso: 2, publicadoParaVendaEm: PUBLICADO, ...extras });

// Docs/home-publica: destacados (mais recente primeiro) + completa com os
// publicados mais novos ate 6; destacado fora do catalogo nao entra.
describe("selecionarDestaques", () => {
  test("sem destacados usa os mais novos, no maximo 6", () => {
    const cursos = Array.from({ length: 8 }, (_, i) => pago(i + 1));
    expect(selecionarDestaques(cursos).map((c) => c.id)).toEqual([8, 7, 6, 5, 4, 3]);
  });

  test("destacados primeiro, do mais recente, e completa sem repetir", () => {
    const cursos = [
      pago(1, { emDestaque: true, destaqueEm: "2026-11-01T00:00:00Z" }),
      pago(2),
      pago(3, { emDestaque: true, destaqueEm: "2026-11-20T00:00:00Z" }),
      pago(4)
    ];
    expect(selecionarDestaques(cursos).map((c) => c.id)).toEqual([3, 1, 4, 2]);
  });

  test("destacado mas fora do catalogo nao entra; filtro por tipo aplica a mesma regra", () => {
    const cursos = [
      pago(1, { emDestaque: true, destaqueEm: "2026-11-20T00:00:00Z", publicadoParaVendaEm: null }),
      pago(2),
      { id: 3, titulo: "Acomp", ehGratuito: true, preco: 0, modeloCurso: 3 }
    ];
    expect(selecionarDestaques(cursos).map((c) => c.id)).toEqual([3, 2]);
    expect(selecionarDestaques(cursos, "acompanhado").map((c) => c.id)).toEqual([3]);
    expect(selecionarDestaques(cursos, "gratis")).toEqual([]);
  });

  test("Acompanhado de R$ 0 e tipo a parte", () => {
    expect(tipoNoCatalogo({ modeloCurso: 3, ehGratuito: true })).toBe("acompanhado");
  });
});
