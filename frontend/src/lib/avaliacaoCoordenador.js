/* Regras da avaliacao do curso pelo coordenador no site (item 1 da
   auditoria de 28/11) - espelham Models/FeedbackCurso.cs no servidor.
   Usadas por CamposAvaliacaoCoordenador, PainelCursoGestao e
   BlocoAvaliacaoCoordenador. */

export const TAMANHO_MAXIMO_TEXTO_AVALIACAO = 2000;

export const AVALIACAO_COORDENADOR_VAZIA = {
  nota: "",
  pontosPositivos: "",
  pontosMelhoria: "",
  observacoes: ""
};

function lerNota(nota) {
  const texto = String(nota ?? "").trim().replace(",", ".");
  if (!texto) {
    return null;
  }
  const numero = Number(texto);
  return Number.isFinite(numero) ? numero : Number.NaN;
}

function temTexto(valor) {
  return Boolean(
    valor.pontosPositivos?.trim() || valor.pontosMelhoria?.trim() || valor.observacoes?.trim()
  );
}

export function validarAvaliacaoCoordenador(valor) {
  const nota = lerNota(valor.nota);
  if (Number.isNaN(nota) || (nota !== null && (nota < 0 || nota > 10))) {
    return "A nota do curso deve ficar entre 0 e 10.";
  }
  if (nota === null && temTexto(valor)) {
    return "Informe a nota do curso (0 a 10) para enviar a avaliação.";
  }
  return "";
}

/** null quando nada foi preenchido (avaliacao opcional). */
export function montarAvaliacaoParaEnvio(valor) {
  const nota = lerNota(valor.nota);
  if (nota === null && !temTexto(valor)) {
    return null;
  }
  return {
    nota,
    pontosPositivos: valor.pontosPositivos?.trim() || null,
    pontosMelhoria: valor.pontosMelhoria?.trim() || null,
    observacoes: valor.observacoes?.trim() || null
  };
}
