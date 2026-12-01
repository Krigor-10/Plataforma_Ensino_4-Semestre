import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import process from "node:process";
import { describe, expect, test } from "vitest";
import { VARIANTE_LOTE_POR_ACAO } from "../lib/trilhaConteudos.js";

// Auditoria de UX, Fase 3 (docs/auditorias/AUDITORIA-UX-WRITING-BOTOES-2026-11-29.md,
// imagem aprovada modais-fase3-antes-depois-2026-12-01.png): Cancelar/Fechar
// neutros, destrutivo em vermelho, verde so para resultado positivo.
// Vitest roda a partir de frontend/ (local e no CI).
const RAIZ = join(process.cwd(), "src");

function arquivosJsx(pasta) {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivosJsx(caminho);
    return nome.endsWith(".jsx") && !nome.includes(".test.") ? [caminho] : [];
  });
}

const FONTES = arquivosJsx(RAIZ).map((caminho) => ({
  arquivo: relative(RAIZ, caminho).replace(/\\/g, "/"),
  codigo: readFileSync(caminho, "utf-8")
}));

function ocorrencias(regex) {
  return FONTES.flatMap(({ arquivo, codigo }) =>
    [...codigo.matchAll(regex)].map((m) => `${arquivo}:${codigo.slice(0, m.index).split("\n").length}`)
  );
}

describe("rodapés de modal", () => {
  test("Cancelar, Fechar e Não nunca ficam vermelhos", () => {
    expect(ocorrencias(/variante="perigo"[^<>]*>\s*(?:<TbX[^>]*\/>\s*)?(?:Cancelar|Fechar|Não)\s*</g)).toEqual([]);
  });

  test("confirmar exclusão ou remoção nunca fica verde", () => {
    expect(ocorrencias(/variante="sucesso"[^<>]*>\s*(?:<Tb\w+[^>]*\/>\s*)?\{[^}]*"Confirmar (?:exclusão|remoção)"/g)).toEqual([]);
  });

  test("lote da tela do módulo: excluir e arquivar em vermelho, o resto em roxo", () => {
    expect(VARIANTE_LOTE_POR_ACAO).toEqual({ publicar: "primario", rascunho: "primario", arquivar: "perigo", excluir: "perigo" });
  });
});
