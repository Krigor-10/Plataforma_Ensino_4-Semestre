/**
 * Assuntos do chamado de suporte (30/11), usados pelo site e pelo app.
 * Mesmos numeros do enum AssuntoChamadoSuporte do servidor (a API nao
 * serializa enum como texto). O assunto decide quem responde: so
 * "Aula, conteudo ou avaliacao" vai para o coordenador do curso escolhido;
 * os outros vao para a administracao.
 */
export const ASSUNTO_OUTRO = 0;
export const ASSUNTO_CURSO = 1;

export const ASSUNTOS_CHAMADO = [
  { valor: ASSUNTO_CURSO, rotulo: "Aula, conteúdo ou avaliação", curto: "Aula ou avaliação" },
  { valor: 2, rotulo: "Pagamento ou compra", curto: "Pagamento" },
  { valor: 3, rotulo: "Certificado", curto: "Certificado" },
  { valor: 4, rotulo: "Conta e acesso", curto: "Conta e acesso" },
  { valor: 5, rotulo: "Problema no site ou no app", curto: "Site ou app" }
];

export function assuntoPrecisaDeCurso(assunto) {
  return Number(assunto) === ASSUNTO_CURSO;
}

/**
 * Texto curto da linha do chamado ("Aula ou avaliação · Python",
 * "Pagamento"). Chamado antigo (assunto Outro) mostra o curso, se tiver,
 * ou "Outro assunto".
 */
export function rotuloAssuntoChamado(chamado) {
  const assunto = ASSUNTOS_CHAMADO.find((item) => item.valor === Number(chamado?.assunto));
  const curso = chamado?.cursoTitulo || null;

  if (!assunto) {
    return curso || "Outro assunto";
  }

  return assunto.valor === ASSUNTO_CURSO && curso ? `${assunto.curto} · ${curso}` : assunto.curto;
}
