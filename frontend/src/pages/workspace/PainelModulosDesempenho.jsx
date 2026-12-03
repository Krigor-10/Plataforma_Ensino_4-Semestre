import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TbChevronDown, TbTrophy } from "react-icons/tb";
import BarraProgresso from "../../components/BarraProgresso.jsx";
import Insignia from "../../components/Insignia.jsx";
import NumeroModulo from "../../components/NumeroModulo.jsx";
import { obterIconeTipoConteudo } from "../../components/PreviaTrilhaAluno.jsx";
import { EmptyState } from "../../components/Primitives.jsx";
import { clampPercent, formatGrade, normalizeContentType, normalizePublicationStatus, normalizeTipoAvaliacao } from "../../lib/format.js";
import { COR_ICONE_QUIZ, corIconeTipoConteudo } from "../../lib/tipoConteudo.js";

const TIPO_QUIZ = 1;
const STATUS_PUBLICADO = 2;

/* Progresso do Professor › curso (SecaoTurmasProfessor.jsx), no mesmo estilo
   do Progresso do aluno (pendencia 17, aprovada em 30/11 com
   docs/historico/progresso-professor/progresso-professor-proposta.png):
   - abas "Modulos | Avaliacoes do curso" (as avaliacoes sem modulo deixam de
     vir abertas em cima dos modulos);
   - modulo em uma linha: numero, titulo, "N conteudos · N quizzes", mini
     barra com o progresso medio, % e "X% concluiram";
   - itens com a cor do tipo; material mostra "N de M alunos" + mini barra;
     quiz mostra quantos responderam; selo so quando NAO publicado.
   Mesmos dados de antes (CursoDesempenhoResponseDto, GET /Cursos/desempenho),
   sem nenhuma conta nova. `acoes` (ex.: Exportar desempenho) vai na linha das
   abas. */
export default function PainelModulosDesempenho({ acoes = null, curso }) {
  const [moduloAbertoId, setModuloAbertoId] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("modulos");
  const avaliacoesCurso = curso.avaliacoesSemModulo || [];
  const temAbas = avaliacoesCurso.length > 0;
  const abaVisivel = temAbas ? abaAtiva : "modulos";
  const totalAlunos = Number(curso.totalAlunos) || 0;

  function alternarModulo(moduloId) {
    setModuloAbertoId((atual) => (atual === moduloId ? null : moduloId));
  }

  return (
    <>
      {temAbas || acoes ? (
        <div className="progresso-professor__topo">
          {temAbas ? (
            <nav aria-label="Seções do progresso" className="abas-matriculas" role="tablist">
              <button
                aria-selected={abaVisivel === "modulos"}
                className={`abas-matriculas__aba${abaVisivel === "modulos" ? " abas-matriculas__aba--ativa" : ""}`}
                onClick={() => setAbaAtiva("modulos")}
                role="tab"
                type="button"
              >
                Módulos <span className="abas-matriculas__contagem">{curso.modulos.length}</span>
              </button>
              <button
                aria-selected={abaVisivel === "avaliacoes"}
                className={`abas-matriculas__aba${abaVisivel === "avaliacoes" ? " abas-matriculas__aba--ativa" : ""}`}
                onClick={() => setAbaAtiva("avaliacoes")}
                role="tab"
                type="button"
              >
                Avaliações do curso <span className="abas-matriculas__contagem">{avaliacoesCurso.length}</span>
              </button>
            </nav>
          ) : null}
          {acoes ? <div className="progresso-professor__acoes">{acoes}</div> : null}
        </div>
      ) : null}

      {abaVisivel === "avaliacoes" ? (
        <div aria-label="Avaliações do curso" className="atividades-curso__lista-modulos" role="tabpanel">
          {avaliacoesCurso.map((avaliacao, indice) => (
            <section className="conteudos-modulo conteudos-modulo--cartao" key={`avaliacao-curso-${avaliacao.avaliacaoId}`}>
              <div className="conteudos-modulo__toggle progresso-professor__linha-avaliacao">
                <div className="conteudos-modulo__info">
                  <span aria-hidden="true" className="conteudos-modulo__icone conteudos-modulo__icone--caixa">
                    <TbTrophy size="1.15rem" />
                  </span>
                  <span className="conteudos-modulo__eyebrow">Avaliação {String(indice + 1).padStart(2, "0")}</span>
                  <span className="conteudos-modulo__titulo">{avaliacao.titulo}</span>
                  <SeloNaoPublicado status={avaliacao.statusPublicacao} />
                  <span className="conteudos-modulo__contagem">
                    {normalizeTipoAvaliacao(avaliacao.tipoAvaliacao)} · {textoParticipantes(avaliacao)}
                  </span>
                </div>
              </div>
            </section>
          ))}
        </div>
      ) : curso.modulos.length === 0 ? (
        <EmptyState message="Este curso ainda não tem módulos cadastrados." />
      ) : (
        <div aria-label="Módulos do curso" className="atividades-curso__lista-modulos" role={temAbas ? "tabpanel" : undefined}>
          {curso.modulos.map((modulo, indice) => {
            const aberto = moduloAbertoId === modulo.moduloId;
            const idDetalhe = `modulo-progresso-detalhe-${modulo.moduloId}`;
            const percentualModulo = clampPercent(modulo.progressoMedio);
            const totalConteudos = modulo.materiais.length;
            const totalQuizzes = modulo.avaliacoes.filter((avaliacao) => Number(avaliacao.tipoAvaliacao) === TIPO_QUIZ).length;
            const totalOutras = modulo.avaliacoes.length - totalQuizzes;
            const resumoModulo =
              [
                totalConteudos ? `${totalConteudos} ${totalConteudos === 1 ? "conteúdo" : "conteúdos"}` : null,
                totalQuizzes ? `${totalQuizzes} quiz${totalQuizzes === 1 ? "" : "zes"}` : null,
                totalOutras ? `${totalOutras} ${totalOutras === 1 ? "avaliação" : "avaliações"}` : null
              ]
                .filter(Boolean)
                .join(" · ") || "Vazio";

            return (
              <section className="conteudos-modulo" key={modulo.moduloId}>
                <header className="conteudos-modulo__cabecalho">
                  <h3 className="conteudos-modulo__cabecalho-wrapper">
                    <button
                      aria-controls={idDetalhe}
                      aria-expanded={aberto}
                      className="conteudos-modulo__toggle"
                      onClick={() => alternarModulo(modulo.moduloId)}
                      type="button"
                    >
                      <div className="conteudos-modulo__info">
                        <NumeroModulo indice={indice} />
                        <span className="conteudos-modulo__titulo">{modulo.titulo}</span>
                        <span className="progresso-modulo-aluno__resumo">
                          <span className="progresso-modulo-aluno__contagem">{resumoModulo}</span>
                          <span className="progresso-modulo-aluno__barra">
                            <BarraProgresso mostrarTexto={false} percentual={percentualModulo} rotuloAria={`Progresso médio em ${modulo.titulo}`} />
                          </span>
                          <span className="progresso-modulo-aluno__percentual">{percentualModulo}%</span>
                          <span className="progresso-professor__concluiram">{clampPercent(modulo.percentualConclusao)}% concluíram</span>
                        </span>
                      </div>
                      <TbChevronDown
                        aria-hidden="true"
                        className={`conteudos-modulo__chevron${aberto ? " conteudos-modulo__chevron--aberto" : ""}`}
                        size="1.1rem"
                      />
                    </button>
                  </h3>
                </header>

                <AnimatePresence initial={false}>
                  {aberto ? (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      id={idDetalhe}
                      initial={{ height: 0, opacity: 0 }}
                      key={`detalhe-modulo-progresso-${modulo.moduloId}`}
                      style={{ overflow: "hidden" }}
                      transition={{ duration: 0.24, ease: "easeInOut" }}
                    >
                      {totalConteudos === 0 && modulo.avaliacoes.length === 0 ? (
                        <p className="texto-vazio progresso-professor__vazio" role="status">
                          Nenhum conteúdo ou avaliação cadastrado neste módulo ainda.
                        </p>
                      ) : (
                        <ul aria-label={`Itens de ${modulo.titulo}`} className="progresso-itens-aluno" role="list">
                          {modulo.materiais.map((material) => {
                            const percentualMaterial = clampPercent(material.percentualConclusao);
                            const concluiram = Number(material.alunosConcluiram) || 0;

                            return (
                              <li className="progresso-itens-aluno__item" key={`material-${material.conteudoDidaticoId}`}>
                                <span
                                  aria-hidden="true"
                                  className={`painel-itens-modulo__icone painel-itens-modulo__icone--${corIconeTipoConteudo(material.tipoConteudo)} progresso-itens-aluno__icone`}
                                >
                                  {obterIconeTipoConteudo(material.tipoConteudo, "0.95rem")}
                                </span>
                                <span className="progresso-itens-aluno__titulo">{material.titulo}</span>
                                <span className="progresso-itens-aluno__tipo">{normalizeContentType(material.tipoConteudo)}</span>
                                <SeloNaoPublicado status={material.statusPublicacao} />
                                <span className="progresso-professor__metrica">
                                  {concluiram} de {totalAlunos} {totalAlunos === 1 ? "aluno" : "alunos"}
                                  <span className="progresso-professor__mini-barra">
                                    <BarraProgresso mostrarTexto={false} percentual={percentualMaterial} rotuloAria={`Conclusão de ${material.titulo}`} />
                                  </span>
                                  <span className="progresso-professor__metrica-percentual">{percentualMaterial}%</span>
                                </span>
                              </li>
                            );
                          })}
                          {modulo.avaliacoes.map((avaliacao) => {
                            const ehQuiz = Number(avaliacao.tipoAvaliacao) === TIPO_QUIZ;

                            return (
                              <li className="progresso-itens-aluno__item" key={`avaliacao-${avaliacao.avaliacaoId}`}>
                                <span aria-hidden="true" className={`painel-itens-modulo__icone painel-itens-modulo__icone--${COR_ICONE_QUIZ} progresso-itens-aluno__icone`}>
                                  <TbTrophy aria-hidden="true" size="0.95rem" />
                                </span>
                                <span className="progresso-itens-aluno__titulo">{avaliacao.titulo}</span>
                                <span className="progresso-itens-aluno__tipo">{normalizeTipoAvaliacao(avaliacao.tipoAvaliacao)}</span>
                                <SeloNaoPublicado status={avaliacao.statusPublicacao} />
                                <span className="progresso-professor__metrica">
                                  {ehQuiz ? textoRespostasQuiz(avaliacao) : textoParticipantes(avaliacao)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

// So aparece quando o item ainda NAO esta publicado (Rascunho/Arquivado) -
// "Publicado" e o normal e deixou de ter selo em cada linha (proposta 30/11).
function SeloNaoPublicado({ status }) {
  if (Number(status) === STATUS_PUBLICADO || normalizePublicationStatus(status) === "Publicado") {
    return null;
  }

  return <Insignia texto={normalizePublicationStatus(status)} variante="aviso" />;
}

function textoParticipantes(avaliacao) {
  const total = Number(avaliacao.totalParticipantes) || 0;
  return `${total} participante${total === 1 ? "" : "s"} · Média ${formatGrade(avaliacao.mediaNota)}`;
}

// Quiz nao tem nota (so precisa ser respondido) - "Media -" nao diz nada aqui.
function textoRespostasQuiz(avaliacao) {
  const total = Number(avaliacao.totalParticipantes) || 0;
  if (total === 0) {
    return "Ninguém respondeu";
  }

  return `${total} ${total === 1 ? "respondeu" : "responderam"} · sem nota`;
}
