import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TbAward, TbCertificate, TbDownload, TbEye, TbLock, TbTrophy } from "react-icons/tb";
import AtalhoAssistente from "../../components/chatbot/AtalhoAssistente.jsx";
import Botao from "../../components/Botao.jsx";
import Modal from "../../components/Modal.jsx";
import { EmptyState, InlineMessage } from "../../components/Primitives.jsx";
import { ApiError, apiRequest } from "../../lib/api.js";
import { formatDate, formatGrade, formatPercent } from "../../lib/format.js";

function estaConcluido(progresso) {
  return Boolean(progresso && Number(progresso.percentualConclusao || 0) >= 100);
}

function buildAchievements({ modulosConcluidos, percentualGeral, totalCertificados, totalConteudosConcluidos }) {
  return [
    {
      id: "primeiro-passo",
      titulo: "Primeiro passo",
      descricao: "Concluiu o 1o conteúdo de um curso.",
      desbloqueada: totalConteudosConcluidos >= 1
    },
    {
      id: "em-ritmo",
      titulo: "Em ritmo",
      descricao: "5 conteúdos concluídos.",
      desbloqueada: totalConteudosConcluidos >= 5
    },
    {
      id: "modulo-completo",
      titulo: "Módulo completo",
      descricao: "Finalizou um módulo inteiro.",
      desbloqueada: modulosConcluidos >= 1
    },
    {
      id: "metade-caminho",
      titulo: "Metade do caminho",
      descricao: "50% de progresso médio nos seus cursos.",
      desbloqueada: percentualGeral >= 50
    },
    {
      id: "primeiro-diploma",
      titulo: "Primeiro diploma",
      descricao: "Conquistou o primeiro certificado de conclusão.",
      desbloqueada: totalCertificados >= 1
    }
  ];
}

export function SecaoCertificados({ avaliacoes = [], matriculaRows = [], onSessionExpired, progressos = {}, usuario }) {
  const [certificadoAberto, setCertificadoAberto] = useState(null);
  const [certificadoEmitido, setCertificadoEmitido] = useState(null);
  const [emitindo, setEmitindo] = useState(false);
  const [erroEmissao, setErroEmissao] = useState("");
  // Fonte unica de verdade pra "certificado disponivel" e o servidor (GET
  // /Certificados/status) - nunca calcular essa regra aqui (percentual/nota
  // locais sao so pra exibicao). Sem isso, um aluno com media abaixo de 7 ou
  // com prova ainda sem correcao via o certificado "liberado" na lista e so
  // descobria que nao podia mesmo emitir ao clicar e receber o erro da API.
  const [statusPorMatriculaId, setStatusPorMatriculaId] = useState(new Map());

  useEffect(() => {
    let ignorar = false;

    async function carregarStatus() {
      try {
        const resposta = await apiRequest("/Certificados/status");
        if (!ignorar) {
          setStatusPorMatriculaId(new Map(resposta.map((item) => [Number(item.matriculaId), item])));
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }
        // Falha ao carregar status nao deve quebrar a tela - certificados so
        // ficam indisponiveis (mais seguro que "liberados" por padrao).
      }
    }

    carregarStatus();

    return () => {
      ignorar = true;
    };
  }, [onSessionExpired]);

  const progressoCursoPorMatricula = useMemo(
    () => new Map((progressos.cursos || []).map((progresso) => [Number(progresso.matriculaId), progresso])),
    [progressos.cursos]
  );

  const avaliacoesPorCurso = useMemo(() => {
    const mapa = new Map();

    avaliacoes.forEach((avaliacao) => {
      // Nota que vale de cada Prova/Exercicio = a melhor tentativa corrigida
      // (decisao F1 da auditoria de 26/11). Quiz nao tem nota.
      const cursoId = Number(avaliacao.cursoId);
      const ehQuiz = Number(avaliacao.tipoAvaliacao) === 1;
      if (!cursoId || ehQuiz || avaliacao.melhorNota === null || typeof avaliacao.melhorNota === "undefined") {
        return;
      }

      const notas = mapa.get(cursoId) || [];
      notas.push(Number(avaliacao.melhorNota));
      mapa.set(cursoId, notas);
    });

    return mapa;
  }, [avaliacoes]);

  const matriculasAprovadas = useMemo(
    () => matriculaRows.filter((matricula) => matricula.status === "Aprovada"),
    [matriculaRows]
  );

  const certificados = useMemo(
    () =>
      matriculasAprovadas.map((matricula) => {
        const progressoCurso = progressoCursoPorMatricula.get(Number(matricula.id));
        // Percentual e nota aqui sao so pra EXIBICAO (ex.: "73% concluido" ou
        // a nota no card) - nunca usados pra decidir se o certificado pode
        // ser emitido, isso vem exclusivamente de statusPorMatriculaId.
        const percentual = Number(progressoCurso?.percentualConclusao || 0);
        const notasAvaliacoes = avaliacoesPorCurso.get(Number(matricula.cursoId)) || [];
        const mediaAvaliacoes = notasAvaliacoes.length
          ? notasAvaliacoes.reduce((total, nota) => total + nota, 0) / notasAvaliacoes.length
          : null;
        const nota = matricula.notaFinal > 0 ? matricula.notaFinal : mediaAvaliacoes;

        const status = statusPorMatriculaId.get(Number(matricula.id));
        const pendencias = status?.pendenciasCertificado || [];

        return {
          id: matricula.id,
          curso: matricula.curso,
          turma: matricula.turma,
          percentual,
          nota,
          // "Emitido" sempre desbloqueado, mesmo que uma avaliacao nova
          // publicada depois tenha gerado uma pendencia (docs/historico/certificados-
          // mobile/PROMPT-agente-certificados-mobile.md, item 13/Causa 1) -
          // certificadoDisponivel do backend ja reflete isso, aqui so deixa
          // explicito.
          // Revogado pelo Admin (decisao F3 da auditoria de 26/11): fica
          // bloqueado, com a data no lugar da pendencia.
          revogadoEm: status?.certificadoRevogadoEm || null,
          desbloqueado:
            !status?.certificadoRevogadoEm && (status?.situacao === "Emitido" || Boolean(status?.certificadoDisponivel)),
          pendencia: status?.certificadoRevogadoEm
            ? `Certificado revogado em ${formatDate(status.certificadoRevogadoEm)}`
            : pendencias[0] || null
        };
      }),
    [avaliacoesPorCurso, matriculasAprovadas, progressoCursoPorMatricula, statusPorMatriculaId]
  );

  const certificadosDesbloqueados = certificados.filter((certificado) => certificado.desbloqueado);

  const percentualGeral = certificados.length
    ? certificados.reduce((total, certificado) => total + certificado.percentual, 0) / certificados.length
    : 0;

  const totalConteudosConcluidos = (progressos.conteudos || []).filter(estaConcluido).length;
  const modulosConcluidos = (progressos.modulos || []).filter(estaConcluido).length;

  const conquistas = buildAchievements({
    modulosConcluidos,
    percentualGeral,
    totalCertificados: certificadosDesbloqueados.length,
    totalConteudosConcluidos
  });

  function imprimirCertificado() {
    window.print();
  }

  async function abrirCertificado(certificado, { imprimirDepois = false } = {}) {
    setCertificadoAberto(certificado);
    setCertificadoEmitido(null);
    setErroEmissao("");
    setEmitindo(true);

    try {
      const resposta = await apiRequest(`/Certificados/matricula/${certificado.id}/emitir`, { method: "POST" });
      setCertificadoEmitido(resposta);

      if (imprimirDepois) {
        setTimeout(imprimirCertificado, 300);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }

      setErroEmissao(err.message || "Não foi possível emitir o certificado agora.");
    } finally {
      setEmitindo(false);
    }
  }

  function fecharCertificado() {
    setCertificadoAberto(null);
    setCertificadoEmitido(null);
    setErroEmissao("");
  }

  return (
    <div className="tela-certificados">
      <header className="banner-certificados" aria-label="Resumo de certificados">
        <div className="banner-certificados__conteudo">
          <div className="banner-certificados__icone-area" aria-hidden="true">
            <TbCertificate size={28} />
          </div>

          <div className="banner-certificados__texto">
            <h2 className="banner-certificados__titulo">Meus certificados</h2>
            <p className="banner-certificados__subtitulo">Conclua seus cursos e conquiste seus diplomas digitais.</p>
          </div>

          <div className="banner-certificados__stats" aria-label="Estatísticas de certificados">
            <div className="banner-certificados__stat">
              <span className="banner-certificados__stat-valor">{certificadosDesbloqueados.length}</span>
              <span className="banner-certificados__stat-rotulo">Conquistados</span>
            </div>
            <div className="banner-certificados__sep" aria-hidden="true" />
            <div className="banner-certificados__stat">
              <span className="banner-certificados__stat-valor">{certificados.length}</span>
              <span className="banner-certificados__stat-rotulo">Cursos</span>
            </div>
          </div>
        </div>
      </header>

      {certificados.length === 0 ? (
        <EmptyState message="Assim que uma inscrição for aprovada e o curso concluído, o certificado aparece aqui." />
      ) : (
        <ul aria-label="Lista de certificados" className="lista-certificados" role="list">
          {certificados.map((certificado) => (
            <li className={`item-certificado${certificado.desbloqueado ? " item-certificado--desbloqueado" : ""}`} key={certificado.id}>
              <div aria-hidden="true" className="item-certificado__faixa" />

              <div className="item-certificado__curso">
                <h3 className="item-certificado__titulo">{certificado.curso}</h3>
                <p className="item-certificado__meta">{certificado.turma}</p>
              </div>

              {certificado.desbloqueado ? (
                <div className="item-certificado__status">
                  <span className="item-certificado__nota">Nota {formatGrade(certificado.nota)} / 10</span>
                </div>
              ) : (
                <div className="item-certificado__status">
                  <span className="item-certificado__nota" style={{ color: "var(--cor-texto-mudo)" }}>
                    {certificado.pendencia || `${formatPercent(certificado.percentual)} concluído`}
                  </span>
                  {certificado.revogadoEm ? null : (
                    <AtalhoAssistente pergunta={`O que falta para eu tirar o certificado de ${certificado.curso}?`} />
                  )}
                </div>
              )}

              <div className="item-certificado__acoes">
                <motion.button
                  aria-label={`Visualizar certificado de ${certificado.curso}`}
                  className="cert-btn-visualizar"
                  disabled={!certificado.desbloqueado}
                  onClick={() => certificado.desbloqueado && abrirCertificado(certificado)}
                  type="button"
                  whileHover={certificado.desbloqueado ? { scale: 1.18 } : {}}
                  whileTap={certificado.desbloqueado ? { scale: 0.9 } : {}}
                  transition={{ type: "spring", stiffness: 400, damping: 18 }}
                >
                  <TbEye aria-hidden="true" size={22} />
                </motion.button>
                <span aria-hidden="true" className="cert-separador" />
                <motion.button
                  aria-label={`Baixar certificado de ${certificado.curso}`}
                  className="cert-btn-baixar"
                  disabled={!certificado.desbloqueado}
                  onClick={() => {
                    if (!certificado.desbloqueado) {
                      return;
                    }
                    abrirCertificado(certificado, { imprimirDepois: true });
                  }}
                  type="button"
                  whileHover={certificado.desbloqueado ? { scale: 1.18 } : {}}
                  whileTap={certificado.desbloqueado ? { scale: 0.9 } : {}}
                  transition={{ type: "spring", stiffness: 400, damping: 18 }}
                >
                  <TbDownload aria-hidden="true" size={22} />
                </motion.button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="titulo-conquistas">
        <h3 className="secao-progresso__titulo" id="titulo-conquistas">Conquistas</h3>
        <ul aria-label="Conquistas" className="grade-conquistas" role="list">
          {conquistas.map((conquista) => (
            <li
              aria-label={`${conquista.titulo} - ${conquista.desbloqueada ? "desbloqueada" : "bloqueada"}`}
              className={`cartao-conquista${conquista.desbloqueada ? " cartao-conquista--desbloqueada" : ""}`}
              key={conquista.id}
            >
              <span aria-hidden="true" className="cartao-conquista__icone">
                <TbTrophy size={28} />
              </span>
              <strong className="cartao-conquista__titulo">{conquista.titulo}</strong>
              <p className="cartao-conquista__descricao">{conquista.descricao}</p>
              {conquista.desbloqueada ? (
                <span aria-hidden="true" className="cartao-conquista__check">✓</span>
              ) : (
                <span aria-hidden="true" className="cartao-conquista__cadeado">
                  <TbLock size={14} />
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {certificadoAberto ? (
        <Modal
          className="modal-caixa--certificado"
          onFechar={fecharCertificado}
          titulo="Certificado de conclusão"
          rodape={
            <footer className="modal-rodape">
              <Botao disabled={!certificadoEmitido} onClick={imprimirCertificado} type="button" variante="primario">
                <TbDownload aria-hidden="true" size={16} /> Baixar / imprimir
              </Botao>
            </footer>
          }
        >
          <div className="certificado-modal">
          {emitindo ? (
            <p className="texto-vazio" role="status">Emitindo certificado...</p>
          ) : erroEmissao ? (
            <InlineMessage tone="error">{erroEmissao}</InlineMessage>
          ) : certificadoEmitido ? (
            <div className="certificate-print-area">
              <figure className="certificate-sheet">
                <div aria-hidden="true" className="certificate-sheet__faixa">
                  <span className="certificate-sheet__selo">
                    <TbAward size={34} />
                  </span>
                </div>

                <div className="certificate-sheet__conteudo">
                  <h3 className="certificate-sheet__titulo">
                    CERTIFICADO<span>DE CONCLUSÃO</span>
                  </h3>

                  <p className="certificate-sheet__intro">Outorgado a</p>
                  <strong className="certificate-sheet__name">{certificadoEmitido.alunoNome}</strong>

                  <p className="certificate-sheet__body">
                    Por ter concluído com aproveitamento o curso de <strong>{certificadoEmitido.cursoTitulo}</strong>
                    {certificadoEmitido.turmaNome ? <> na turma {certificadoEmitido.turmaNome}</> : null}, com nota final{" "}
                    {formatGrade(certificadoEmitido.notaFinal)} de 10,0.
                  </p>

                  <p className="certificate-sheet__data">{formatDate(certificadoEmitido.emitidoEm)}</p>
                  <p className="certificate-sheet__escola">Oferecido pela escola: <strong>CodeRyse Academy</strong></p>

                  <div className="certificate-sheet__assinaturas">
                    <div className="certificate-sheet__assinatura">
                      <span className="certificate-sheet__linha" />
                      <span>Coordenação Acadêmica</span>
                    </div>
                    <TbAward aria-hidden="true" className="certificate-sheet__laurel" size={22} />
                    <div className="certificate-sheet__assinatura">
                      <span className="certificate-sheet__linha" />
                      <span>CodeRyse Academy</span>
                    </div>
                  </div>

                  <p className="certificate-sheet__verificacao">
                    Código de verificação: <strong>{certificadoEmitido.codigoVerificacao}</strong>
                    <br />
                    Verifique a autenticidade em {window.location.origin}/verificar/{certificadoEmitido.codigoVerificacao}
                  </p>
                </div>
              </figure>
            </div>
          ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
