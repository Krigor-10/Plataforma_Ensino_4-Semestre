import { useEffect, useMemo, useState } from "react";
import { TbArrowBackUp, TbLockOpen, TbStarFilled } from "react-icons/tb";

import BarraProgresso from "./BarraProgresso.jsx";
import Insignia from "./Insignia.jsx";
import { EmptyState } from "./Primitives.jsx";
import { getCourseCover } from "../data/courseCovers.js";
import { resolverImagemCurso } from "../lib/courseImage.js";
import { apiRequest } from "../lib/api.js";
import { formatGrade } from "../lib/format.js";
import { abaProfessorDoCurso, rotuloAvisoCoordenador } from "../lib/situacaoCurso.js";

/* Grade de cards de curso do professor, ponto de entrada compartilhado por
   Conteudos, Avaliacoes e Progresso (cada uma monta seu proprio resumo por
   curso e so passa o texto/badge que faz sentido pra ela). Mesmo padrao
   visual (catalogo-card/catalogo-grade) da grade de cursos do aluno.
   `percentual` e opcional: quando informado, mostra a mesma barra de
   progresso (BarraProgresso) usada no card compacto de "Meus cursos"/
   Conteudos do aluno, no lugar do badge de texto.

   `comAbas` (pendencia 13 de 30/11): abas "Em andamento | Encerrados" no
   mesmo estilo das abas do Coordenador (abas-matriculas). A aba escolhida
   fica guardada na sessao e vale para as tres telas do professor, para o
   "Voltar" de dentro de um curso cair na mesma aba. A grade do aluno nao
   passa `comAbas` e continua igual. */
const CHAVE_ABA = "coderyse:aba-cursos-professor";

const ABAS = [
  { id: "andamento", rotulo: "Em andamento", vazio: "Nenhum curso em andamento." },
  { id: "encerrados", rotulo: "Encerrados", vazio: "Nenhum curso encerrado." }
];

// Busca por titulo (pendencia 6 de 30/11), sem acento e sem diferenciar
// maiusculas, igual a tela Cursos do Admin/Coordenador.
function normalizarBusca(valor) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function lerAbaGuardada() {
  try {
    return sessionStorage.getItem(CHAVE_ABA) === "encerrados" ? "encerrados" : "andamento";
  } catch {
    return "andamento";
  }
}

// Auditoria de 01/12 (itens 4 e 6): so nas telas do professor (comAbas) -
// nota do encerramento do coordenador (Encerrados) e selo de devolvido/
// reaberto (Em andamento). Erro de rede: a grade so fica sem esses detalhes.
function useSituacaoCoordenador(ativo) {
  const [porCursoId, setPorCursoId] = useState(() => new Map());

  useEffect(() => {
    if (!ativo) return undefined;
    let efeitoAtivo = true;
    Promise.resolve()
      .then(() => apiRequest("/Cursos/meus/situacao-coordenador"))
      .then((lista) => {
        if (efeitoAtivo && Array.isArray(lista)) {
          setPorCursoId(new Map(lista.map((item) => [Number(item.cursoId), item])));
        }
      })
      .catch(() => {});
    return () => {
      efeitoAtivo = false;
    };
  }, [ativo]);

  return porCursoId;
}

export default function GradeCursosProfessor({ busca = "", comAbas = false, cursos, mensagemVazia, onSelecionar }) {
  const [aba, setAba] = useState(lerAbaGuardada);
  const situacaoCoordenadorPorCursoId = useSituacaoCoordenador(comAbas);
  const termo = normalizarBusca(busca);

  // A busca vale antes das abas: as contagens mostram quantos cursos de cada
  // aba batem com o que foi digitado.
  const encontrados = useMemo(
    () => (termo ? cursos.filter(({ curso }) => normalizarBusca(curso.titulo).includes(termo)) : cursos),
    [cursos, termo]
  );

  const contagem = useMemo(() => {
    const total = { andamento: 0, encerrados: 0 };
    encontrados.forEach(({ curso }) => {
      total[abaProfessorDoCurso(curso)] += 1;
    });
    return total;
  }, [encontrados]);

  if (!cursos.length) {
    return <EmptyState message={mensagemVazia} />;
  }

  function selecionarAba(proxima) {
    setAba(proxima);
    try {
      sessionStorage.setItem(CHAVE_ABA, proxima);
    } catch {
      // sem sessionStorage (modo restrito): a aba so nao fica guardada
    }
  }

  const visiveis = comAbas ? encontrados.filter(({ curso }) => abaProfessorDoCurso(curso) === aba) : encontrados;
  const abaAtual = ABAS.find((item) => item.id === aba);
  const mensagemSemResultado = termo
    ? `Nenhum curso${comAbas ? (aba === "encerrados" ? " encerrado" : " em andamento") : ""} encontrado para "${busca.trim()}".`
    : comAbas
      ? abaAtual.vazio
      : mensagemVazia;

  return (
    <>
      {comAbas ? (
        <div className="linha-abas-status">
          <nav aria-label="Situação dos cursos" className="abas-matriculas" role="tablist">
            {ABAS.map((item) => (
              <button
                aria-selected={aba === item.id}
                className={`abas-matriculas__aba${aba === item.id ? " abas-matriculas__aba--ativa" : ""}`}
                key={item.id}
                onClick={() => selecionarAba(item.id)}
                role="tab"
                type="button"
              >
                {item.rotulo} <span className="abas-matriculas__contagem">{contagem[item.id]}</span>
              </button>
            ))}
          </nav>
        </div>
      ) : null}

      {visiveis.length === 0 ? (
        <EmptyState message={mensagemSemResultado} />
      ) : (
        <ul aria-label="Cursos do professor" className="catalogo-grade" role="list">
          {visiveis.map(({ badge, curso, percentual, resumo, rodapeEsquerda }) => {
            const situacaoCoordenador = situacaoCoordenadorPorCursoId.get(Number(curso.id));
            const emEncerrados = abaProfessorDoCurso(curso) === "encerrados";
            const nota = emEncerrados ? situacaoCoordenador?.notaEncerramento : null;
            const aviso = !emEncerrados ? situacaoCoordenador?.aviso : null;
            return (
            <li key={curso.id}>
              <button className="catalogo-card catalogo-card--acionavel" onClick={() => onSelecionar(curso.id)} type="button">
                <img
                  alt=""
                  className="catalogo-card__imagem"
                  loading="lazy"
                  src={resolverImagemCurso(curso)}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = getCourseCover(curso);
                  }}
                />
                <div className="catalogo-card__corpo">
                  {aviso ? (
                    <span className="selo-curso-devolvido">
                      {aviso === "Reabertura" ? <TbLockOpen aria-hidden="true" size={13} /> : <TbArrowBackUp aria-hidden="true" size={13} />}
                      {rotuloAvisoCoordenador(aviso, situacaoCoordenador?.avisoPerfilAutor)}
                    </span>
                  ) : null}
                  <strong className="catalogo-card__titulo" title={curso.titulo}>{curso.titulo}</strong>
                  <p className="catalogo-card__data">{resumo}</p>
                  {nota !== null && nota !== undefined ? (
                    <p className="nota-coordenador-card" title="Nota do coordenador no encerramento do curso">
                      <TbStarFilled aria-hidden="true" size={14} /> {formatGrade(nota)}
                      <span>nota do coordenador</span>
                    </p>
                  ) : null}
                  {percentual !== undefined ? <BarraProgresso percentual={percentual} /> : null}
                  <footer className="catalogo-card__rodape-aluno">
                    <span className="catalogo-card__codigo">{rodapeEsquerda}</span>
                    {typeof badge === "string" ? <Insignia texto={badge} /> : badge || null}
                  </footer>
                </div>
              </button>
            </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
