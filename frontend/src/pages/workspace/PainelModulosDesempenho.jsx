import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { TbChevronDown, TbTrophy } from "react-icons/tb";
import DetalheModuloDesempenho from "../../components/DetalheModuloDesempenho.jsx";
import NumeroModulo from "../../components/NumeroModulo.jsx";
import Insignia from "../../components/Insignia.jsx";
import { EmptyState } from "../../components/Primitives.jsx";
import { formatGrade, normalizePublicationStatus, normalizeTipoAvaliacao } from "../../lib/format.js";

/* Bloco de Modulos (accordion) + Avaliacoes sem modulo do Progresso do
   Professor (SecaoTurmasProfessor.jsx), consumindo CursoDesempenhoResponseDto
   (GET /Cursos/desempenho). So visualizacao/analise, sem nenhuma acao
   administrativa. Admin e Coordenador tem sua propria tela unica do curso
   (PainelCursoGestao.jsx), que reaproveita so o detalhe do modulo
   (DetalheModuloDesempenho.jsx) com `contextoCoordenador` - ver aquele
   componente pro que essa prop muda (oculta tipo de conteudo/status de
   publicacao, troca "X% concluido" por "N alunos concluiram · X%"). */
export default function PainelModulosDesempenho({ contextoCoordenador = false, curso }) {
  const [moduloAbertoId, setModuloAbertoId] = useState(null);
  const [avaliacoesCursoAbertas, setAvaliacoesCursoAbertas] = useState(true);

  function alternarModulo(moduloId) {
    setModuloAbertoId((atual) => (atual === moduloId ? null : moduloId));
  }

  return (
    <>
      {curso.avaliacoesSemModulo?.length > 0 ? (
        <section className="conteudos-modulo conteudos-modulo--avaliacoes-curso" aria-label="Avaliações do curso">
          <header className="conteudos-modulo__cabecalho">
            <h3 className="conteudos-modulo__cabecalho-wrapper">
              <button
                aria-controls="avaliacoes-curso-detalhe"
                aria-expanded={avaliacoesCursoAbertas}
                className="conteudos-modulo__toggle"
                onClick={() => setAvaliacoesCursoAbertas((atual) => !atual)}
                type="button"
              >
                <div className="conteudos-modulo__info">
                  <span aria-hidden="true" className="conteudos-modulo__icone conteudos-modulo__icone--caixa">
                    <TbTrophy size="1.15rem" />
                  </span>
                  <span className="conteudos-modulo__titulo">Avaliações do curso</span>
                  <span className="conteudos-modulo__contagem">
                    {curso.avaliacoesSemModulo.length} {curso.avaliacoesSemModulo.length === 1 ? "avaliação" : "avaliações"}
                  </span>
                </div>
                <TbChevronDown
                  aria-hidden="true"
                  className={`conteudos-modulo__chevron${avaliacoesCursoAbertas ? " conteudos-modulo__chevron--aberto" : ""}`}
                  size="1.1rem"
                />
              </button>
            </h3>
          </header>

          <AnimatePresence initial={false}>
            {avaliacoesCursoAbertas ? (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                id="avaliacoes-curso-detalhe"
                initial={{ height: 0, opacity: 0 }}
                key="avaliacoes-curso-detalhe-motion"
                style={{ overflow: "hidden" }}
                transition={{ duration: 0.24, ease: "easeInOut" }}
              >
                <p className="atividades-curso__meta conteudos-modulo__descricao">Provas e exercícios vinculados direto ao curso, sem módulo.</p>
                <ul aria-label="Avaliações vinculadas direto ao curso" className="atividades-curso__lista" role="list">
                  {curso.avaliacoesSemModulo.map((avaliacao) => (
                    <li className="atividades-curso__item atividades-curso__item--quiz" key={`avaliacao-curso-${avaliacao.avaliacaoId}`}>
                      <div className="atividades-curso__linha">
                        <span aria-hidden="true" className="atividades-curso__icone atividades-curso__icone--quiz">
                          <TbTrophy aria-hidden="true" size="1.75rem" />
                        </span>
                        <div className="atividades-curso__corpo">
                          <strong className="atividades-curso__item-titulo">{avaliacao.titulo}</strong>
                          <p className="atividades-curso__meta">
                            <span>{normalizeTipoAvaliacao(avaliacao.tipoAvaliacao)}</span>
                            {contextoCoordenador ? null : (
                              <>
                                <span aria-hidden="true" className="atividades-curso__separador">·</span>
                                <Insignia texto={normalizePublicationStatus(avaliacao.statusPublicacao)} />
                              </>
                            )}
                          </p>
                        </div>
                        <div className="atividades-curso__metrica">
                          {avaliacao.totalParticipantes} participante{avaliacao.totalParticipantes === 1 ? "" : "s"} · Média {formatGrade(avaliacao.mediaNota)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      ) : null}

      {curso.modulos.length === 0 ? (
        <EmptyState message="Este curso ainda não tem módulos cadastrados." />
      ) : (
        <div className="atividades-curso__lista-modulos">
          {curso.modulos.map((modulo, indice) => {
            const aberto = moduloAbertoId === modulo.moduloId;
            const idDetalhe = `modulo-progresso-detalhe-${modulo.moduloId}`;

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
                        <span className="conteudos-modulo__contagem">
                          {modulo.totalMateriais} {modulo.totalMateriais === 1 ? "material" : "materiais"}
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
                      <DetalheModuloDesempenho contextoCoordenador={contextoCoordenador} modulo={modulo} />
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
