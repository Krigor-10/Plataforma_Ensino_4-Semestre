import { isCursoVisivelNoCatalogoPublico } from "../data/appConfig.js";

/* Regras do catalogo para quem ainda nao tem o curso: Home publica,
   pagina /cursos e Catalogo do aluno.

   Tipos (decisao do usuario de 30/11): "Com acompanhamento" e um tipo a
   parte, independente do preco - o Acompanhado de R$ 0 nao entra em Gratis;
   Gratis e Pagos ficam so com os cursos sem acompanhamento. */
const MODELO_ACOMPANHADO = 3;

export const TIPOS_CATALOGO = [
  { id: "todos", rotulo: "Todos", vazio: "Nenhum curso encontrado." },
  { id: "gratis", rotulo: "Grátis", vazio: "Nenhum curso grátis encontrado." },
  { id: "pagos", rotulo: "Pagos", vazio: "Nenhum curso pago encontrado." },
  { id: "acompanhado", rotulo: "Com acompanhamento", vazio: "Nenhum curso com acompanhamento encontrado." }
];

export function tipoNoCatalogo(curso) {
  if (Number(curso?.modeloCurso) === MODELO_ACOMPANHADO) {
    return "acompanhado";
  }

  return curso?.ehGratuito ? "gratis" : "pagos";
}

export function cursoDoTipo(curso, tipo) {
  return tipo === "todos" || tipoNoCatalogo(curso) === tipo;
}

export function contarPorTipo(cursos) {
  const total = { todos: cursos.length, gratis: 0, pagos: 0, acompanhado: 0 };
  cursos.forEach((curso) => {
    total[tipoNoCatalogo(curso)] += 1;
  });
  return total;
}

function normalizarBusca(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// Busca por titulo, sem acento e sem diferenciar maiusculas.
export function filtrarPorBusca(cursos, busca) {
  const termo = normalizarBusca(busca);
  return termo ? cursos.filter((curso) => normalizarBusca(curso.titulo).includes(termo)) : cursos;
}

export const MAXIMO_DESTAQUES = 6;

/* Vitrine da Home (decisoes de 11/11 e 01/12): os cursos destacados pelo
   Admin (o marcado mais recentemente primeiro) e, se faltar, completa com os
   publicados mais novos (id decrescente), sem repetir, ate 6. Com um tipo
   escolhido, a mesma regra so dentro daquele tipo. Curso destacado mas fora
   do catalogo (despublicado/encerrado) nao entra. */
export function selecionarDestaques(cursos, tipo = "todos", maximo = MAXIMO_DESTAQUES) {
  const visiveis = (Array.isArray(cursos) ? cursos : [])
    .filter(isCursoVisivelNoCatalogoPublico)
    .filter((curso) => cursoDoTipo(curso, tipo));

  const destacados = visiveis
    .filter((curso) => curso.emDestaque)
    .sort((a, b) => new Date(b.destaqueEm || 0) - new Date(a.destaqueEm || 0));

  const ids = new Set(destacados.map((curso) => curso.id));
  const complemento = visiveis.filter((curso) => !ids.has(curso.id)).sort((a, b) => Number(b.id) - Number(a.id));

  return [...destacados, ...complemento].slice(0, maximo);
}
