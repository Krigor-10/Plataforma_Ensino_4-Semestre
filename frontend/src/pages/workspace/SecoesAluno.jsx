import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  TbAlertTriangle,
  TbArrowLeft,
  TbArrowRight,
  TbAward,
  TbCheck,
  TbChevronDown,
  TbChevronRight,
  TbChevronUp,
  TbCircleCheck,
  TbClock,
  TbEye,
  TbFileText,
  TbHelpCircle,
  TbLayoutGrid,
  TbLock,
  TbPlayerPlay,
  TbRefresh,
  TbRepeat,
  TbTarget,
  TbTrophy,
  TbX
} from "react-icons/tb";
import AtalhoAssistente from "../../components/chatbot/AtalhoAssistente.jsx";
import { EmptyState, InlineMessage, StatusPill } from "../../components/Primitives.jsx";
import BarraProgresso from "../../components/BarraProgresso.jsx";
import Botao from "../../components/Botao.jsx";
import BotaoVoltar from "../../components/BotaoVoltar.jsx";
import CartaoCursoModulo from "../../components/CartaoCursoModulo.jsx";
import FaixaAcoesCurso from "../../components/FaixaAcoesCurso.jsx";
import GradeCursosProfessor from "../../components/GradeCursosProfessor.jsx";
import Modal from "../../components/Modal.jsx";
import NumeroModulo from "../../components/NumeroModulo.jsx";
import ModalCompraTentativaExtra, { AvisoReprovadaTentativaExtra } from "../../components/TentativaExtra.jsx";
import { useBloqueioScroll } from "../../hooks/useBloqueioScroll.js";
import { useToast } from "../../hooks/useToast.jsx";
import { CartaoCursoMatricula } from "./SecaoMatriculas.jsx";
import { RevisaoTentativaAvaliacao } from "./RevisaoTentativaAvaliacao.jsx";
import TelaModuloGestaoAluno, { encontrarProximoPassoAluno, montarItensOrdenadosAluno, quizFoiEnviado } from "./TelaModuloGestaoAluno.jsx";
import { obterIconeTipoConteudo } from "../../components/PreviaTrilhaAluno.jsx";
import { COR_ICONE_QUIZ, corIconeTipoConteudo } from "../../lib/tipoConteudo.js";
import { ApiError, apiRequest, resolverUrlArquivo } from "../../lib/api.js";
import { mapById } from "../../lib/dashboard.js";
import { abaAlunoDoCurso, rotuloModeloDoCurso } from "../../lib/situacaoCurso.js";
import {
  clampPercent,
  formatDate,
  formatGrade,
  formatPercent,
  normalizeContentType,
  normalizeProgressStatus,
  normalizeStatus,
  parseApiDate,
  progressStatusTone,
  timestampFromApiDate
} from "../../lib/format.js";
import FaixaSituacaoCertificado from "../../components/FaixaSituacaoCertificado.jsx";
import { useAssistenteChatbotOpcional } from "../../hooks/useAssistenteChatbot.jsx";
import { useStatusCertificados } from "../../hooks/useStatusCertificados.js";

const ACADEMIC_ACCENTS = [
  { solid: "#22c55e", border: "rgba(143, 179, 154, 0.34)", soft: "rgba(143, 179, 154, 0.07)" },
  { solid: "#38bdf8", border: "rgba(133, 174, 191, 0.34)", soft: "rgba(133, 174, 191, 0.07)" },
  { solid: "#f59e0b", border: "rgba(184, 160, 111, 0.34)", soft: "rgba(184, 160, 111, 0.07)" },
  { solid: "#a78bfa", border: "rgba(156, 145, 184, 0.34)", soft: "rgba(156, 145, 184, 0.07)" },
  { solid: "#fb7185", border: "rgba(181, 139, 150, 0.34)", soft: "rgba(181, 139, 150, 0.07)" },
  { solid: "#14b8a6", border: "rgba(130, 170, 163, 0.34)", soft: "rgba(130, 170, 163, 0.07)" },
  { solid: "#84cc16", border: "rgba(168, 184, 120, 0.34)", soft: "rgba(168, 184, 120, 0.07)" },
  { solid: "#f97316", border: "rgba(187, 146, 114, 0.34)", soft: "rgba(187, 146, 114, 0.07)" },
  { solid: "#6366f1", border: "rgba(134, 141, 183, 0.34)", soft: "rgba(134, 141, 183, 0.07)" },
  { solid: "#ef4444", border: "rgba(185, 135, 135, 0.34)", soft: "rgba(185, 135, 135, 0.07)" },
  { solid: "#06b6d4", border: "rgba(120, 170, 180, 0.34)", soft: "rgba(120, 170, 180, 0.07)" },
  { solid: "#d946ef", border: "rgba(173, 136, 180, 0.34)", soft: "rgba(173, 136, 180, 0.07)" }
];

const EMPTY_SET = new Set();

/* PROGRESSO DO ALUNO — mesmo layout/componentes do Progresso do Professor
   (PainelModulosDesempenho.jsx): grade de cards pra escolher o curso, depois
   atividades-curso__cabecalho + grade-estatisticas + accordion de modulos
   (conteudos-modulo), so que com KPIs e status na perspectiva do proprio
   aluno (progresso/nota) em vez de metricas agregadas de turma. Substitui o
   carrossel anterior. */
export function SecaoCursosAluno({
  avaliacoes = [],
  conteudos,
  cursoIdSelecionado = null,
  cursos,
  matriculaIdsComPagamentoPendente = EMPTY_SET,
  matriculas,
  modulos = [],
  onNavigate,
  onSessionExpired,
  progressos = {},
  turmas
}) {
  // Fonte unica de verdade pra "certificado disponivel" e o servidor (GET
  // /Certificados/status, ver CertificadoService.ObterPendenciasAsync) -
  // nunca o percentual de progresso local (que nao sabe de avaliacao
  // formal/nota minima/curso Acompanhado ainda nao encerrado). Mesmo padrao
  // ja usado em SecaoCertificados.jsx.
  const { porMatriculaId: statusCertificadoPorMatriculaId } = useStatusCertificados(onSessionExpired);

  const cursoPorId = useMemo(() => mapById(cursos), [cursos]);
  const turmaPorId = useMemo(() => mapById(turmas), [turmas]);
  const modulosPorCursoId = useMemo(() => agruparModulosPorCurso(modulos), [modulos]);
  const progressoCursoPorMatricula = useMemo(
    () => new Map((progressos.cursos || []).map((progresso) => [progresso.matriculaId, progresso])),
    [progressos.cursos]
  );
  const progressoModuloPorChave = useMemo(
    () => new Map((progressos.modulos || []).map((progresso) => [`${progresso.matriculaId}-${progresso.moduloId}`, progresso])),
    [progressos.modulos]
  );
  const progressoConteudoPorConteudoId = useMemo(
    () => new Map((progressos.conteudos || []).map((progresso) => [progresso.conteudoDidaticoId, progresso])),
    [progressos.conteudos]
  );

  // Agrupado por CursoId, nao TurmaId: desde a matricula automatica (ver
  // pendencia_fase_b_remocao_turma na memoria do projeto), boa parte das
  // matriculas nao tem turma nenhuma vinculada (matricula.turmaId null),
  // enquanto os conteudos continuam tendo turmaId (da turma padrao unica do
  // curso) - filtrar por turmaId ficava sempre vazio pra esses alunos. Curso
  // so pode ter uma turma (TurmaService.CriarTurmaAsync), entao agrupar por
  // curso nunca perde nada e corrige o caso sem turma.
  const resumoConteudosPorCurso = useMemo(() => {
    const resumo = new Map();

    conteudos.forEach((conteudo) => {
      const cursoId = Number(conteudo.cursoId);
      const resumoAtual = resumo.get(cursoId) || {
        total: 0,
        modulos: new Set(),
        ultimaPublicacao: null
      };

      resumoAtual.total += 1;
      resumoAtual.modulos.add(conteudo.moduloId);

      const dataCandidata = conteudo.publicadoEm || conteudo.atualizadoEm || conteudo.criadoEm || null;
      if (!resumoAtual.ultimaPublicacao || timestampFromApiDate(dataCandidata) > timestampFromApiDate(resumoAtual.ultimaPublicacao)) {
        resumoAtual.ultimaPublicacao = dataCandidata;
      }

      resumo.set(cursoId, resumoAtual);
    });

    return resumo;
  }, [conteudos]);

  const linhasMatriculasAprovadas = useMemo(
    () =>
      [...matriculas]
        .filter(
          (matricula) =>
            normalizeStatus(matricula.status) === "Aprovada" && !matriculaIdsComPagamentoPendente.has(matricula.id)
        )
        .sort((matriculaA, matriculaB) => {
          const tituloCursoA = cursoPorId.get(matriculaA.cursoId)?.titulo || "";
          const tituloCursoB = cursoPorId.get(matriculaB.cursoId)?.titulo || "";
          const comparacaoCurso = tituloCursoA.localeCompare(tituloCursoB, "pt-BR");

          if (comparacaoCurso !== 0) {
            return comparacaoCurso;
          }

          const nomeTurmaA = turmaPorId.get(matriculaA.turmaId)?.nomeTurma || "";
          const nomeTurmaB = turmaPorId.get(matriculaB.turmaId)?.nomeTurma || "";
          return nomeTurmaA.localeCompare(nomeTurmaB, "pt-BR");
        })
        .map((matricula) => {
          const resumoCurso = resumoConteudosPorCurso.get(Number(matricula.cursoId)) || null;
          const progressoCurso = progressoCursoPorMatricula.get(matricula.id);
          const modulosDoCurso = modulosPorCursoId.get(Number(matricula.cursoId)) || [];

          return {
            id: matricula.id,
            cursoId: matricula.cursoId,
            curso: cursoPorId.get(matricula.cursoId)?.titulo || `Curso #${matricula.cursoId}`,
            turmaId: matricula.turmaId,
            turma: turmaPorId.get(matricula.turmaId)?.nomeTurma || matricula.turma?.nomeTurma || null,
            materiais: resumoCurso?.total || 0,
            modulos: modulosDoCurso.length || resumoCurso?.modulos.size || 0,
            progresso: progressoCurso?.percentualConclusao || 0,
            ultimaPublicacao: resumoCurso?.ultimaPublicacao || null,
            notaFinal: matricula.notaFinal ?? 0,
            certificadoEmitidoEm: matricula.certificadoEmitidoEm || null,
            certificadoRevogadoEm: matricula.certificadoRevogadoEm || null
          };
        }),
    [cursoPorId, matriculaIdsComPagamentoPendente, matriculas, modulosPorCursoId, progressoCursoPorMatricula, resumoConteudosPorCurso, turmaPorId]
  );

  const linhaSelecionada = useMemo(
    () =>
      cursoIdSelecionado
        ? linhasMatriculasAprovadas.find((linha) => Number(linha.cursoId) === cursoIdSelecionado) || null
        : null,
    [cursoIdSelecionado, linhasMatriculasAprovadas]
  );

  const detalheCursoSelecionado = useMemo(() => {
    const linha = linhaSelecionada;
    if (!linha) {
      return null;
    }

    const grupos = new Map();
    const avaliacoesDoCurso = avaliacoes.filter((avaliacao) => Number(avaliacao.cursoId) === Number(linha.cursoId));

    function garantirGrupo(moduloId, tituloModulo) {
      const chave = moduloId || `sem-modulo-${tituloModulo || "geral"}`;
      const grupo = grupos.get(chave) || {
        id: chave,
        moduloId,
        titulo: tituloModulo || "Módulo sem título",
        conteudos: [],
        avaliacoes: []
      };

      grupos.set(chave, grupo);
      return grupo;
    }

    (modulosPorCursoId.get(Number(linha.cursoId)) || []).forEach((modulo) => {
      garantirGrupo(modulo.id, modulo.titulo);
    });

    conteudos
      .filter((conteudo) => Number(conteudo.cursoId) === Number(linha.cursoId))
      .sort((conteudoA, conteudoB) => {
        const comparacaoModulo = (conteudoA.moduloTitulo || "").localeCompare(conteudoB.moduloTitulo || "", "pt-BR");
        if (comparacaoModulo !== 0) {
          return comparacaoModulo;
        }

        if ((conteudoA.ordemExibicao ?? 0) !== (conteudoB.ordemExibicao ?? 0)) {
          return (conteudoA.ordemExibicao ?? 0) - (conteudoB.ordemExibicao ?? 0);
        }

        return (conteudoA.titulo || "").localeCompare(conteudoB.titulo || "", "pt-BR");
      })
      .forEach((conteudo) => {
        const grupo = garantirGrupo(conteudo.moduloId, conteudo.moduloTitulo);
        grupo.conteudos.push(conteudo);
      });

    avaliacoesDoCurso.forEach((avaliacao) => {
      const grupo = garantirGrupo(avaliacao.moduloId, avaliacao.moduloTitulo);
      grupo.avaliacoes.push(avaliacao);
    });

    const modulos = [...grupos.values()].map((grupo) => {
      const progressoModulo = progressoModuloPorChave.get(`${linha.id}-${grupo.moduloId}`);
      const concluidos = progressoModulo?.conteudosConcluidos ?? grupo.conteudos.filter((conteudo) => estaConcluido(progressoConteudoPorConteudoId.get(conteudo.id))).length;
      const conteudosComProgresso = grupo.conteudos.map((conteudo) => {
        const progressoConteudo = progressoConteudoPorConteudoId.get(conteudo.id);

        return {
          ...conteudo,
          concluido: estaConcluido(progressoConteudo),
          progresso: progressoConteudo?.percentualConclusao || 0,
          statusProgresso: progressoConteudo?.statusProgresso || 1
        };
      });

      return {
        ...grupo,
        conteudos: conteudosComProgresso,
        avaliacoes: grupo.avaliacoes.sort((avaliacaoA, avaliacaoB) =>
          (avaliacaoA.titulo || "").localeCompare(avaliacaoB.titulo || "", "pt-BR")
        ),
        concluidos,
        progresso: progressoModulo?.percentualConclusao || calcularProgressoModulo(conteudosComProgresso),
        status: progressoModulo?.statusProgresso || 1
      };
    });

    return {
      ...linha,
      modulos,
      certificadoDisponivel: Boolean(statusCertificadoPorMatriculaId.get(Number(linha.id))?.certificadoDisponivel)
    };
  }, [
    avaliacoes,
    conteudos,
    linhaSelecionada,
    modulosPorCursoId,
    progressoConteudoPorConteudoId,
    progressoModuloPorChave,
    statusCertificadoPorMatriculaId
  ]);

  function selecionarCurso(cursoId) {
    onNavigate?.(`/app/meus-cursos/${cursoId}`);
  }

  function voltarParaLista() {
    onNavigate?.("/app/meus-cursos");
  }

  if (!linhasMatriculasAprovadas.length) {
    return (
      <div className="tela-progresso">
        <p className="texto-vazio texto-vazio--central" role="status">
          Assim que uma inscrição for aprovada, os seus cursos ativos vão aparecer aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="tela-progresso">
      {!detalheCursoSelecionado ? (
        <GradeCursosProfessor
          abasAluno
          cursos={linhasMatriculasAprovadas.map((linha) => ({
            aba: abaAlunoDoCurso(linha),
            curso: cursoPorId.get(linha.cursoId) || { id: linha.cursoId, titulo: linha.curso, descricao: "" },
            resumo: `${linha.modulos} módulo${linha.modulos === 1 ? "" : "s"}`,
            rodapeEsquerda: linha.turma,
            percentual: clampPercent(linha.progresso)
          }))}
          mensagemVazia="Assim que uma inscrição for aprovada, os seus cursos ativos vão aparecer aqui."
          onSelecionar={selecionarCurso}
        />
      ) : (
        <DetalheProgressoCurso
          cursoPorId={cursoPorId}
          detalhe={detalheCursoSelecionado}
          onNavigate={onNavigate}
          onVoltar={voltarParaLista}
          statusCertificado={statusCertificadoPorMatriculaId.get(Number(detalheCursoSelecionado.id)) || null}
        />
      )}
    </div>
  );
}

/* KPIs do cartao do curso do aluno (CartaoCursoModulo variante media) -
   os mesmos na tela Progresso › curso e na trilha do curso (docs/
   TelaConteudosProfessor/PROMPT-agente-cabecalho-curso-5-telas.md, 2.3).
   "Itens concluidos" = conteudos + quizzes (pendencia de 28/11, docs/
   progresso-aluno/PENDENTE-progresso-aluno.md: o antigo "Conteudos
   concluidos" mostrava 4/4 com os modulos dizendo 5 de 5 + 3 de 3). Quiz
   conta quando foi enviado (mesma regra da trilha). Nota final verde >= 7,
   vermelha < 7, igual a linha da avaliacao. */
function montarKpisCursoAluno({ itensConcluidos, modulosConcluidos, nota = null, totalItens, totalModulos }) {
  const notaNumero = nota === null || nota === undefined ? null : Number(nota);

  return [
    {
      id: "modulos",
      icone: <TbLayoutGrid aria-hidden="true" size={16} />,
      rotulo: "Módulos concluídos",
      valor: `${modulosConcluidos}/${totalModulos}`
    },
    {
      id: "itens",
      icone: <TbCircleCheck aria-hidden="true" size={16} />,
      rotulo: "Itens concluídos",
      valor: `${itensConcluidos}/${totalItens}`
    },
    {
      id: "nota",
      icone: <TbAward aria-hidden="true" size={16} />,
      rotulo: "Nota final",
      valor:
        notaNumero === null ? (
          "—"
        ) : (
          <span className={`avaliacao-aluno__nota--${notaNumero >= NOTA_MINIMA_APROVACAO_LINHA ? "aprovada" : "abaixo"}`}>
            {formatGrade(notaNumero)}
          </span>
        )
    }
  ];
}

/* Progresso › curso do aluno - proposta v3 aprovada em 29/11 (docs/
   progresso-aluno/progresso-aluno-proposta-v3.png):
   - cartao do curso com "Itens concluidos" e nota colorida;
   - faixa de situacao do certificado (o cartao verde/cadeado do fim saiu);
   - abas Modulos | Avaliacoes (a segunda so quando ha Prova/Exercicio);
   - linha do modulo: "N aulas · N quizzes", barra, % e ✓ ao concluir;
   - itens em uma linha, icone na cor do TIPO com check verde no canto
     (igual a tela do modulo); a direita, "✓ Concluido" na aula e
     "✓ Respondido" no quiz (pedido de 29/11, depois de ver na tela). */
function DetalheProgressoCurso({ cursoPorId, detalhe, onNavigate, onVoltar, statusCertificado = null }) {
  const assistente = useAssistenteChatbotOpcional();
  const [moduloAbertoId, setModuloAbertoId] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("modulos");
  const percentual = clampPercent(detalhe.progresso);
  // Prova/Exercicio (tipoAvaliacao !== 1) nao e item do modulo (nao entra no
  // PercentualConclusao do backend) - vai para a aba Avaliacoes.
  const modulosComItens = detalhe.modulos
    .map((modulo) => ({ ...modulo, quizzes: modulo.avaliacoes.filter((avaliacao) => Number(avaliacao.tipoAvaliacao) === 1) }))
    .filter((modulo) => modulo.conteudos.length > 0 || modulo.quizzes.length > 0);
  const avaliacoesFormais = detalhe.modulos
    .flatMap((modulo) => modulo.avaliacoes)
    .filter((avaliacao) => Number(avaliacao.tipoAvaliacao) !== 1)
    .sort((left, right) => (left.titulo || "").localeCompare(right.titulo || "", "pt-BR"));
  const modulosConcluidos = modulosComItens.filter((modulo) => modulo.progresso >= 100).length;
  const totalItens = modulosComItens.reduce((total, modulo) => total + modulo.conteudos.length + modulo.quizzes.length, 0);
  const itensConcluidos = modulosComItens.reduce(
    (total, modulo) =>
      total + modulo.conteudos.filter((conteudo) => conteudo.concluido).length + modulo.quizzes.filter(quizFoiEnviado).length,
    0
  );
  // "Nota final" so faz sentido quando o curso tem avaliacao formal - sem
  // ela, matricula.notaFinal fica 0 por padrao (nunca foi lancada).
  const curso = cursoPorId.get(detalhe.cursoId) || { titulo: detalhe.curso, descricao: "", imagemUrl: "" };
  const selo = obterSeloCursoAluno({
    certificadoEmitidoEm: detalhe.certificadoEmitidoEm || statusCertificado?.certificadoEmitidoEm || null,
    certificadoRevogadoEm: detalhe.certificadoRevogadoEm,
    progresso: percentual
  });
  const kpisCurso = montarKpisCursoAluno({
    itensConcluidos,
    modulosConcluidos,
    nota: avaliacoesFormais.length > 0 ? detalhe.notaFinal ?? 0 : null,
    totalItens,
    totalModulos: modulosComItens.length
  });
  const abaVisivel = avaliacoesFormais.length > 0 ? abaAtiva : "modulos";

  function alternarModulo(moduloId) {
    setModuloAbertoId((atual) => (atual === moduloId ? null : moduloId));
  }

  return (
    <div className="conteudos-aluno">
      <BotaoVoltar caminho={`Progresso › ${curso.titulo}`} destino="Progresso" onClick={onVoltar} />

      <CartaoCursoModulo
        curso={curso}
        kpis={kpisCurso}
        legendaProgresso={`${percentual}% do curso concluído`}
        percentual={percentual}
        selo={selo}
        variante="medio"
      />

      {/* Situacao do certificado (item 3 da auditoria de 28/11), agora tambem
          com "Emitido" + "Ver meu certificado" - o cartao do fim saiu (v3).
          Curso ainda em andamento: "Continuar curso" leva para a trilha. */}
      <FaixaSituacaoCertificado
        onFalarComSuporte={
          assistente
            ? () => assistente.abrirChamadoNoAssistente(`Minha nota final no curso ${curso.titulo} ficou abaixo de 7,00 e não tenho mais tentativas. Quais são as opções?`)
            : null
        }
        onIrParaAvaliacoes={onNavigate ? () => onNavigate(`/app/avaliacoes/${detalhe.cursoId}`) : null}
        onVerCertificado={onNavigate ? () => onNavigate("/app/certificados") : null}
        status={statusCertificado}
        temTentativaLiberada={avaliacoesFormais.some((avaliacao) => obterDisponibilidadeAvaliacao(avaliacao).podeRealizar)}
      >
        {percentual < 100 && modulosComItens.length > 0 && onNavigate ? (
          <Botao className="linha-icone-texto" onClick={() => onNavigate(`/app/conteudos/${detalhe.cursoId}`)} tamanho="pequeno" variante="primario">
            <TbChevronRight aria-hidden="true" size="1rem" /> Continuar curso
          </Botao>
        ) : null}
      </FaixaSituacaoCertificado>

      {avaliacoesFormais.length > 0 ? (
        <nav aria-label="Seções do progresso" className="abas-matriculas progresso-aluno__abas" role="tablist">
          <button
            aria-selected={abaVisivel === "modulos"}
            className={`abas-matriculas__aba${abaVisivel === "modulos" ? " abas-matriculas__aba--ativa" : ""}`}
            onClick={() => setAbaAtiva("modulos")}
            role="tab"
            type="button"
          >
            Módulos <span className="abas-matriculas__contagem">{modulosComItens.length}</span>
          </button>
          <button
            aria-selected={abaVisivel === "avaliacoes"}
            className={`abas-matriculas__aba${abaVisivel === "avaliacoes" ? " abas-matriculas__aba--ativa" : ""}`}
            onClick={() => setAbaAtiva("avaliacoes")}
            role="tab"
            type="button"
          >
            Avaliações <span className="abas-matriculas__contagem">{avaliacoesFormais.length}</span>
          </button>
        </nav>
      ) : null}

      {abaVisivel === "avaliacoes" ? (
        // Mesmas linhas da tela Avaliacoes do aluno (tela-avaliacoes-aluno da a
        // nota colada no titulo e os tamanhos de la).
        <div aria-label="Avaliações do curso" className="atividades-curso__lista-modulos tela-avaliacoes-aluno" role="tabpanel">
          {avaliacoesFormais.map((avaliacao, indice) => (
            <section className="conteudos-modulo conteudos-modulo--cartao" key={avaliacao.id}>
              <header className="conteudos-modulo__cabecalho">
                <h3 className="conteudos-modulo__cabecalho-wrapper">
                  <button
                    className="conteudos-modulo__toggle"
                    onClick={() => onNavigate?.(`/app/avaliacoes/${detalhe.cursoId}`)}
                    type="button"
                  >
                    <InfoLinhaAvaliacaoAluno avaliacao={avaliacao} indice={indice} />
                    <TbChevronRight aria-hidden="true" className="conteudos-modulo__chevron" size="1.1rem" />
                  </button>
                </h3>
              </header>
            </section>
          ))}
        </div>
      ) : modulosComItens.length === 0 ? (
        <EmptyState message="Este curso ainda não possui módulos publicados." />
      ) : (
        <div aria-label="Módulos do curso" className="atividades-curso__lista-modulos" role="tabpanel">
          {modulosComItens.map((modulo, indice) => {
            const aberto = moduloAbertoId === modulo.id;
            const idDetalhe = `progresso-modulo-detalhe-${modulo.id}`;
            const percentualModulo = clampPercent(modulo.progresso);
            const concluidoModulo = percentualModulo >= 100;
            const totalAulas = modulo.conteudos.length;
            const totalQuizzes = modulo.quizzes.length;
            const resumoModulo = [
              totalAulas ? `${totalAulas} ${totalAulas === 1 ? "conteúdo" : "conteúdos"}` : null,
              totalQuizzes ? `${totalQuizzes} quiz${totalQuizzes === 1 ? "" : "zes"}` : null
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <section className="conteudos-modulo" key={modulo.id}>
                <header className="conteudos-modulo__cabecalho">
                  <h3 className="conteudos-modulo__cabecalho-wrapper">
                    <button
                      aria-controls={idDetalhe}
                      aria-expanded={aberto}
                      className="conteudos-modulo__toggle"
                      onClick={() => alternarModulo(modulo.id)}
                      type="button"
                    >
                      <div className="conteudos-modulo__info">
                        <NumeroModulo indice={indice} />
                        <span className="conteudos-modulo__titulo">{modulo.titulo}</span>
                        <span className="progresso-modulo-aluno__resumo">
                          <span className="progresso-modulo-aluno__contagem">{resumoModulo}</span>
                          <span className="progresso-modulo-aluno__barra">
                            <BarraProgresso mostrarTexto={false} percentual={percentualModulo} rotuloAria={`Progresso de ${modulo.titulo}`} />
                          </span>
                          <span className="progresso-modulo-aluno__percentual">{percentualModulo}%</span>
                          {concluidoModulo ? (
                            <TbCheck aria-label="Módulo concluído" className="progresso-modulo-aluno__ok" size="1rem" />
                          ) : null}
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
                      key={`detalhe-progresso-modulo-${modulo.id}`}
                      style={{ overflow: "hidden" }}
                      transition={{ duration: 0.24, ease: "easeInOut" }}
                    >
                      <ul aria-label={`Itens de ${modulo.titulo}`} className="progresso-itens-aluno" role="list">
                        {modulo.conteudos.map((conteudo) => (
                          <li className="progresso-itens-aluno__item" key={`conteudo-${conteudo.id}`}>
                            <span
                              aria-hidden="true"
                              className={`painel-itens-modulo__icone painel-itens-modulo__icone--${corIconeTipoConteudo(conteudo.tipoConteudo)} progresso-itens-aluno__icone`}
                            >
                              {obterIconeTipoConteudo(conteudo.tipoConteudo, "0.95rem")}
                              {conteudo.concluido ? (
                                <span className="painel-itens-modulo__icone-ok">
                                  <TbCheck size="0.6rem" strokeWidth={3.5} />
                                </span>
                              ) : null}
                            </span>
                            <span className="progresso-itens-aluno__titulo">{conteudo.titulo}</span>
                            <span className="progresso-itens-aluno__tipo">{normalizeContentType(conteudo.tipoConteudo)}</span>
                            {/* Pedido de 29/11: "✓ Concluído" a direita, como o
                                "✓ Respondido" do quiz, para a linha nao ficar vazia. */}
                            {conteudo.concluido ? (
                              <span className="progresso-itens-aluno__respondido">
                                <TbCheck aria-hidden="true" size="0.85rem" /> Concluído
                              </span>
                            ) : (
                              <span className="visualmente-oculto">Pendente</span>
                            )}
                          </li>
                        ))}
                        {modulo.quizzes.map((quiz) => {
                          const respondido = quizFoiEnviado(quiz);

                          return (
                            <li className="progresso-itens-aluno__item" key={`quiz-${quiz.id}`}>
                              <span aria-hidden="true" className={`painel-itens-modulo__icone painel-itens-modulo__icone--${COR_ICONE_QUIZ} progresso-itens-aluno__icone`}>
                                <TbTrophy aria-hidden="true" size="0.95rem" />
                                {respondido ? (
                                  <span className="painel-itens-modulo__icone-ok">
                                    <TbCheck size="0.6rem" strokeWidth={3.5} />
                                  </span>
                                ) : null}
                              </span>
                              <span className="progresso-itens-aluno__titulo">{quiz.titulo}</span>
                              <span className="progresso-itens-aluno__tipo">Quiz</span>
                              {respondido ? (
                                <span className="progresso-itens-aluno__respondido">
                                  <TbCheck aria-hidden="true" size="0.85rem" /> Respondido
                                </span>
                              ) : (
                                <span className="visualmente-oculto">Pendente</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function useExecucaoAvaliacao({ onRefresh, onSessionExpired }) {
  const [avaliacaoParaConfirmar, setAvaliacaoParaConfirmar] = useState(null);
  const [avaliacaoEmExecucao, setAvaliacaoEmExecucao] = useState(null);
  const [questoes, setQuestoes] = useState([]);
  const [respostas, setRespostas] = useState({});
  const [carregandoQuestoes, setCarregandoQuestoes] = useState(false);
  const [enviandoRespostas, setEnviandoRespostas] = useState(false);
  const [mensagem, setMensagem] = useState({ tone: "", message: "" });
  const [indiceAtual, setIndiceAtual] = useState(0);
  const [apoioAberto, setApoioAberto] = useState(true);
  const [resultadoTentativa, setResultadoTentativa] = useState(null);
  const [tempoRestanteSegundos, setTempoRestanteSegundos] = useState(null);
  const [revisaoAberta, setRevisaoAberta] = useState(false);
  const [revisaoDireta, setRevisaoDireta] = useState(null);
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  // Momento em que o aluno abriu a avaliacao (mandado no envio) e o codigo
  // do ultimo erro de envio, usado so pra mostrar "Abrir de novo" quando o
  // professor mudou as questoes - docs/historico/bugs/PROMPT-agente-envio-avaliacao-
  // alterada-durante-resposta.md.
  const [iniciadaEm, setIniciadaEm] = useState(null);
  const [erroEnvioCodigo, setErroEnvioCodigo] = useState(null);
  const tempoRestanteRef = useRef(null);
  tempoRestanteRef.current = tempoRestanteSegundos;

  // Persiste o progresso (respostas + questao atual + prazo) a cada mudanca,
  // pra sobreviver a fechar a aba/recarregar/navegar pra outra tela — nunca
  // marca a avaliacao como concluida nem cria tentativa nenhuma, so evita
  // perder o que o aluno ja tinha respondido. So roda enquanto a tentativa
  // esta realmente em andamento (questoes carregadas, ainda sem resultado).
  useEffect(() => {
    if (!avaliacaoEmExecucao || resultadoTentativa || carregandoQuestoes || !questoes.length) {
      return;
    }

    salvarRascunhoAvaliacao(avaliacaoEmExecucao.id, {
      indiceAtual,
      respostas,
      iniciadaEm,
      tentativasRealizadasNoMomento: avaliacaoEmExecucao.tentativasRealizadas || 0,
      prazoFinal: tempoRestanteRef.current !== null ? Date.now() + tempoRestanteRef.current * 1000 : null,
      salvoEm: Date.now()
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avaliacaoEmExecucao, resultadoTentativa, carregandoQuestoes, questoes, indiceAtual, respostas, iniciadaEm]);

  useBloqueioScroll(Boolean(avaliacaoEmExecucao));

  useEffect(() => {
    if (!avaliacaoEmExecucao) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !enviandoRespostas) {
        tentarFecharExecucao();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [avaliacaoEmExecucao, enviandoRespostas]);

  useEffect(() => {
    if (!avaliacaoEmExecucao || resultadoTentativa || carregandoQuestoes || tempoRestanteSegundos === null) {
      return undefined;
    }

    if (tempoRestanteSegundos <= 0) {
      submeterRespostas(true);
      return undefined;
    }

    const temporizador = setTimeout(() => {
      setTempoRestanteSegundos((atual) => (atual === null ? null : atual - 1));
    }, 1000);

    return () => clearTimeout(temporizador);
  }, [avaliacaoEmExecucao, carregandoQuestoes, enviandoRespostas, resultadoTentativa, tempoRestanteSegundos]);

  function abrirConfirmacaoAvaliacao(avaliacao) {
    const disponibilidade = obterDisponibilidadeAvaliacao(avaliacao);
    if (!disponibilidade.podeRealizar) {
      setMensagem({ tone: "warning", message: disponibilidade.mensagem });
      return;
    }

    setAvaliacaoParaConfirmar(avaliacao);
  }

  function abrirRevisaoTentativa(avaliacao) {
    if (!avaliacao.ultimaTentativaId || Number(avaliacao.ultimoStatusTentativa) !== 3) {
      setMensagem({ tone: "warning", message: "A revisão desta tentativa ainda não está disponível." });
      return;
    }

    setRevisaoDireta({ avaliacaoId: avaliacao.id, tentativaId: avaliacao.ultimaTentativaId, titulo: avaliacao.titulo });
  }

  async function abrirExecucaoAvaliacao(avaliacao) {
    const rascunho = rascunhoAvaliacaoValido(avaliacao);

    setAvaliacaoParaConfirmar(null);
    setAvaliacaoEmExecucao(avaliacao);
    setQuestoes([]);
    setRespostas(rascunho?.respostas || {});
    setMensagem({ tone: "", message: "" });
    setIndiceAtual(rascunho?.indiceAtual || 0);
    setApoioAberto(true);
    setResultadoTentativa(null);
    setRevisaoAberta(false);
    setErroEnvioCodigo(null);
    setIniciadaEm(rascunho?.iniciadaEm || new Date().toISOString());

    if (rascunho?.prazoFinal) {
      setTempoRestanteSegundos(Math.max(0, Math.round((rascunho.prazoFinal - Date.now()) / 1000)));
    } else {
      setTempoRestanteSegundos(avaliacao.tempoLimiteMinutos > 0 ? avaliacao.tempoLimiteMinutos * 60 : null);
    }

    setCarregandoQuestoes(true);

    try {
      const proximasQuestoes = await apiRequest(`/Avaliacoes/${avaliacao.id}/aluno/questoes`);
      setQuestoes(proximasQuestoes);

      if (rascunho) {
        // Mantem as respostas restauradas, descartando qualquer id de questao
        // que nao exista mais (ex.: professor removeu uma questao depois que
        // o rascunho foi salvo) e garantindo que o indice continua valido.
        const idsValidos = new Set(proximasQuestoes.map((questao) => questao.id));
        setRespostas((atual) =>
          Object.fromEntries(Object.entries(atual).filter(([id]) => idsValidos.has(Number(id))))
        );
        setIndiceAtual((atual) => Math.max(0, Math.min(atual, proximasQuestoes.length - 1)));
      } else {
        setRespostas(criarRespostasIniciais(proximasQuestoes));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }

      setMensagem({ tone: "error", message: err.message || "Não foi possível carregar as questões agora." });
    } finally {
      setCarregandoQuestoes(false);
    }
  }

  function fecharExecucaoAvaliacao() {
    if (enviandoRespostas) {
      return;
    }

    setAvaliacaoEmExecucao(null);
    setQuestoes([]);
    setRespostas({});
    setMensagem({ tone: "", message: "" });
    setIndiceAtual(0);
    setResultadoTentativa(null);
    setRevisaoAberta(false);
    setTempoRestanteSegundos(null);
    setConfirmandoSaida(false);
    setIniciadaEm(null);
    setErroEnvioCodigo(null);
  }

  // Fechar (X, Esc ou botao "Sair") enquanto a tentativa esta em andamento
  // nao pode sair direto - pede confirmacao, pra nao perder respostas por
  // engano. Sem tentativa carregada ainda, ou depois do resultado (ja
  // enviado de verdade), fecha direto: nao ha "abandono" real a confirmar.
  function tentarFecharExecucao() {
    if (!avaliacaoEmExecucao || resultadoTentativa || carregandoQuestoes) {
      fecharExecucaoAvaliacao();
      return;
    }

    setConfirmandoSaida(true);
  }

  function refazerAvaliacao() {
    if (avaliacaoEmExecucao) {
      abrirExecucaoAvaliacao(avaliacaoEmExecucao);
    }
  }

  function irParaQuestao(indice) {
    setIndiceAtual(Math.max(0, Math.min(indice, questoes.length - 1)));
    setApoioAberto(true);
    setMensagem({ tone: "", message: "" });
  }

  // Validacao do botao "Proxima questao": verifica SOMENTE a questao atual
  // (a que o aluno esta tentando deixar), nunca a proxima que ainda vai
  // carregar. Navegacao livre pelos indicadores de progresso continua sem
  // essa checagem — e so um atalho de revisao, nao o fluxo principal.
  function avancarQuestao() {
    const atual = questoes[indiceAtual];

    if (atual && !questaoRespondida(atual)) {
      setMensagem({ tone: "error", message: `Responda a questão ${atual.ordem} antes de avancar.` });
      return;
    }

    irParaQuestao(indiceAtual + 1);
  }

  function questaoRespondida(questao) {
    const resposta = respostas[questao.id];

    if (Number(questao.tipoQuestao) === 3) {
      return Boolean(String(resposta?.respostaTexto || "").trim());
    }

    return Boolean(resposta?.alternativaId);
  }

  function atualizarAlternativa(questaoId, alternativaId) {
    setRespostas((current) => ({
      ...current,
      [questaoId]: {
        ...(current[questaoId] || { questaoId }),
        alternativaId,
        respostaTexto: ""
      }
    }));
  }

  function atualizarRespostaTexto(questaoId, respostaTexto) {
    setRespostas((current) => ({
      ...current,
      [questaoId]: {
        ...(current[questaoId] || { questaoId }),
        alternativaId: null,
        respostaTexto
      }
    }));
  }

  function enviarRespostas(event) {
    event.preventDefault();

    if (!avaliacaoEmExecucao || !questoes.length) {
      return;
    }

    const pendente = questoes.find((questao) => {
      const resposta = respostas[questao.id];

      if (Number(questao.tipoQuestao) === 3) {
        return !String(resposta?.respostaTexto || "").trim();
      }

      return !resposta?.alternativaId;
    });

    if (pendente) {
      setMensagem({ tone: "error", message: `Responda a questão ${pendente.ordem} antes de enviar.` });
      return;
    }

    submeterRespostas();
  }

  async function submeterRespostas(porTempoEsgotado = false) {
    if (!avaliacaoEmExecucao || !questoes.length || enviandoRespostas) {
      return;
    }

    const payload = {
      iniciadaEm,
      respostas: questoes.map((questao) => {
        const resposta = respostas[questao.id];

        return {
          questaoId: questao.id,
          alternativaId: resposta?.alternativaId || null,
          respostaTexto: String(resposta?.respostaTexto || "").trim()
        };
      })
    };

    setEnviandoRespostas(true);
    setErroEnvioCodigo(null);
    setMensagem(
      porTempoEsgotado
        ? { tone: "warning", message: "Tempo esgotado. Enviando suas respostas automaticamente." }
        : { tone: "", message: "" }
    );

    try {
      const tentativa = await apiRequest(`/Avaliacoes/${avaliacaoEmExecucao.id}/aluno/respostas`, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setResultadoTentativa(tentativa);
      removerRascunhoAvaliacao(avaliacaoEmExecucao.id);
      onRefresh?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }

      // O professor arquivou/despublicou/excluiu a avaliacao ou trocou as
      // questoes enquanto o aluno respondia - as respostas continuam no
      // rascunho local (so apagado no envio com sucesso, acima) pra nao se
      // perderem - docs/historico/bugs/PROMPT-agente-envio-avaliacao-alterada-durante-
      // resposta.md.
      const codigo = err instanceof ApiError ? err.codigo : null;
      const mensagemPorCodigo = {
        AVALIACAO_REMOVIDA: "O professor removeu esta avaliação enquanto você respondia. Suas respostas não puderam ser enviadas e não contam como tentativa.",
        AVALIACAO_INDISPONIVEL: "Esta avaliação foi retirada do ar pelo professor e não aceita mais envios. Suas respostas não contam como tentativa.",
        AVALIACAO_ALTERADA: "O professor alterou as questões desta avaliação enquanto você respondia. Abra a avaliação de novo para ver a versão atual."
      };

      setErroEnvioCodigo(codigo || null);
      setMensagem({ tone: "error", message: mensagemPorCodigo[codigo] || err.message || "Não foi possível enviar a avaliação agora." });
    } finally {
      setEnviandoRespostas(false);
    }
  }

  const questaoAtual = questoes[indiceAtual] || null;
  const ehUltimaQuestao = indiceAtual === questoes.length - 1;

  const modais = (
    <>
      {avaliacaoParaConfirmar ? (
        <Modal
          onFechar={() => setAvaliacaoParaConfirmar(null)}
          titulo="Antes de começar"
          rodape={
            <footer className="modal-rodape">
              <Botao onClick={() => setAvaliacaoParaConfirmar(null)} type="button" variante="fantasma">
                Cancelar
              </Botao>
              <Botao onClick={() => abrirExecucaoAvaliacao(avaliacaoParaConfirmar)} type="button" variante="primario">
                <TbPlayerPlay aria-hidden="true" size={15} /> Iniciar
              </Botao>
            </footer>
          }
        >
          <div className="quiz-confirmacao">
            <h3 className="quiz-confirmacao__titulo">{avaliacaoParaConfirmar.titulo}</h3>
            <p className="quiz-confirmacao__curso">
              {avaliacaoParaConfirmar.cursoTitulo || "Curso"} - {avaliacaoParaConfirmar.turmaNome || "Turma"}
            </p>

            <dl className="quiz-confirmacao__resumo">
              <div className="quiz-confirmacao__resumo-item">
                <dt><TbHelpCircle aria-hidden="true" size={14} /> Questões</dt>
                <dd>{avaliacaoParaConfirmar.totalQuestoes || 0}</dd>
              </div>
              <div className="quiz-confirmacao__resumo-item">
                <dt><TbClock aria-hidden="true" size={14} /> Tempo limite</dt>
                <dd>
                  {avaliacaoParaConfirmar.tempoLimiteMinutos > 0
                    ? `${avaliacaoParaConfirmar.tempoLimiteMinutos} minutos`
                    : "Sem limite"}
                </dd>
              </div>
              {Number(avaliacaoParaConfirmar.tipoAvaliacao) !== 1 ? (
                <div className="quiz-confirmacao__resumo-item">
                  <dt><TbTarget aria-hidden="true" size={14} /> Nota máxima</dt>
                  <dd>{formatScore(avaliacaoParaConfirmar.notaMaxima)}</dd>
                </div>
              ) : null}
              <div className="quiz-confirmacao__resumo-item">
                <dt><TbRepeat aria-hidden="true" size={14} /> Tentativas</dt>
                <dd>
                  {(avaliacaoParaConfirmar.tentativasRealizadas || 0) + 1} de {avaliacaoParaConfirmar.tentativasPermitidas || 1}
                </dd>
              </div>
            </dl>

            {Number(avaliacaoParaConfirmar.tipoAvaliacao) === 1 ? (
              <InlineMessage tone="info">Quiz é uma atividade formativa: conta para o seu progresso, não gera nota acadêmica.</InlineMessage>
            ) : null}

            {avaliacaoParaConfirmar.tempoLimiteMinutos > 0 ? (
              <div className="quiz-confirmacao__aviso">
                <TbAlertTriangle aria-hidden="true" size={18} />
                <p>O cronometro inicia assim que você confirmar. Certifique-se de estar em um ambiente sem interrupções.</p>
              </div>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {avaliacaoEmExecucao ? (() => {
        const ehQuizExecucao = Number(avaliacaoEmExecucao.tipoAvaliacao) === 1;
        const corrigida = resultadoTentativa ? Number(resultadoTentativa.statusTentativa) === 3 : false;
        const porcentagem =
          resultadoTentativa && Number(resultadoTentativa.notaMaxima) > 0
            ? (Number(resultadoTentativa.notaBruta) / Number(resultadoTentativa.notaMaxima)) * 100
            : 0;
        const tentativasUsadas = (avaliacaoEmExecucao.tentativasRealizadas || 0) + 1;
        const tentativasPermitidas = avaliacaoEmExecucao.tentativasPermitidas || 1;
        const podeRefazer = tentativasUsadas < tentativasPermitidas;
        // Tentativa extra paga (30/11): reprovou (Prova/Exercicio abaixo de
        // 7,0) na ultima tentativa e ainda pode comprar extra -> dica no rodape.
        const podeComprarExtraDepois =
          !podeRefazer &&
          !ehQuizExecucao &&
          corrigida &&
          Number(resultadoTentativa?.notaBruta) < 7 &&
          Number(avaliacaoEmExecucao.tentativasExtrasCompradas || 0) < Number(avaliacaoEmExecucao.maximoTentativasExtras || 2);

        return (
        <>
        <Modal
          className={resultadoTentativa ? "modal-caixa--resultado-avaliacao" : "modal-caixa--avaliacao modal-caixa--avaliacao-execucao"}
          fecharComoVoltar={ehQuizExecucao && !resultadoTentativa}
          onFechar={tentarFecharExecucao}
          titulo={avaliacaoEmExecucao.titulo}
          rodape={
            resultadoTentativa ? (
              <footer className="modal-rodape">
                <Botao
                  onClick={fecharExecucaoAvaliacao}
                  className="linha-icone-texto"
                  style={{ marginRight: "auto" }}
                  type="button"
                  variante="primario"
                >
                  <TbArrowLeft aria-hidden="true" size={16} /> Voltar às avaliações
                </Botao>
                {podeRefazer ? (
                  <Botao
                    onClick={refazerAvaliacao}
                    className="linha-icone-texto"
                    type="button"
                    variante="secundario"
                  >
                    <TbRefresh aria-hidden="true" size={16} /> Refazer avaliação
                  </Botao>
                ) : (
                  <span className="resultado-avaliacao__tentativas">
                    {podeComprarExtraDepois
                      ? "Limite de tentativas atingido · você pode comprar uma nova tentativa na lista de avaliações"
                      : "Limite de tentativas atingido"}
                  </span>
                )}
              </footer>
            ) : questaoAtual && !carregandoQuestoes ? (
              <footer className="modal-rodape">
                <div className="quiz-acoes">
                  {indiceAtual > 0 ? (
                    <Botao disabled={enviandoRespostas} onClick={() => irParaQuestao(indiceAtual - 1)} type="button" variante="fantasma">
                      <TbArrowLeft aria-hidden="true" size={16} /> Voltar
                    </Botao>
                  ) : (
                    <span />
                  )}

                  {ehUltimaQuestao ? (
                    <Botao
                      disabled={enviandoRespostas}
                      form="quiz-form-execucao"
                      key="enviar-avaliacao"
                      type="submit"
                      variante="primario"
                    >
                      {enviandoRespostas ? "Enviando..." : ehQuizExecucao ? "Confirmar" : "Enviar avaliação"}
                    </Botao>
                  ) : (
                    <Botao disabled={enviandoRespostas} key="proxima-questao" onClick={avancarQuestao} type="button" variante="primario">
                      Próxima questão <TbArrowRight aria-hidden="true" size={16} />
                    </Botao>
                  )}
                </div>
              </footer>
            ) : null
          }
        >
          {resultadoTentativa ? (
                <section
                  aria-labelledby="resultado-avaliacao-titulo"
                  className={`resultado-avaliacao resultado-avaliacao--${corrigida ? "sucesso" : "pendente"}`}
                >
                  <div aria-hidden="true" className="resultado-avaliacao__icone">
                    {corrigida ? <TbCheck size={30} /> : <TbFileText size={26} />}
                  </div>

                  <h3 className="resultado-avaliacao__titulo" id="resultado-avaliacao-titulo">
                    {ehQuizExecucao ? "Quiz concluído" : corrigida ? "Avaliação corrigida" : "Respostas enviadas"}
                  </h3>

                  <p className="resultado-avaliacao__descricao">
                    {ehQuizExecucao
                      ? "Quiz é uma atividade formativa: sua participação já foi registrada e conta para o seu progresso no módulo/curso, sem gerar nota acadêmica."
                      : corrigida
                        ? "A correção automática foi concluída e sua nota já está disponível abaixo."
                        : "Suas respostas foram registradas. As questões dissertativas aguardam correção do professor — a nota abaixo considera apenas as questões já corrigidas automaticamente."}
                  </p>

                  <div
                    aria-label={`Aproveitamento: ${formatPercent(porcentagem)}`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={Math.round(porcentagem)}
                    className="resultado-avaliacao__barra-wrap"
                    role="progressbar"
                  >
                    <div className="resultado-avaliacao__barra" style={{ width: `${Math.max(0, Math.min(porcentagem, 100))}%` }} />
                  </div>
                  <p className="resultado-avaliacao__porcentagem">{formatPercent(porcentagem)}</p>

                  <dl className="resultado-avaliacao__notas">
                    <div className="resultado-avaliacao__nota-item">
                      <dt>{ehQuizExecucao ? "Acertos" : "Nota obtida"}</dt>
                      <dd>
                        {formatScore(resultadoTentativa.notaBruta)} / {formatScore(resultadoTentativa.notaMaxima)}
                      </dd>
                    </div>
                    <div className="resultado-avaliacao__nota-item">
                      <dt>{ehQuizExecucao ? "Percentual de acerto" : "Aproveitamento"}</dt>
                      <dd>{formatPercent(porcentagem)}</dd>
                    </div>
                    <div className="resultado-avaliacao__nota-item">
                      <dt>Tentativas usadas</dt>
                      <dd>{tentativasUsadas} de {tentativasPermitidas}</dd>
                    </div>
                  </dl>

                  {corrigida ? (
                    <Botao onClick={() => setRevisaoAberta(true)} type="button" variante="primario">
                      <TbEye aria-hidden="true" size={16} /> Ver revisão detalhada
                    </Botao>
                  ) : null}
                </section>
          ) : carregandoQuestoes ? (
            <EmptyState message="Carregando questões da avaliação." />
          ) : (
            <>
              <header className="quiz-cabecalho">
                <div className="quiz-embutido__info">
                  <p className="quiz-embutido__curso">{avaliacaoEmExecucao.cursoTitulo || "Curso"} - {avaliacaoEmExecucao.turmaNome || "Turma"}</p>
                </div>
                <div className="quiz-cabecalho__steps">
                  <span className="quiz-cabecalho__contador">Questão {indiceAtual + 1} de {questoes.length}</span>
                  <nav aria-label="Progresso da avaliação" className="quiz-steps">
                    {questoes.map((questao, indice) => (
                      <button
                        aria-current={indice === indiceAtual ? "step" : undefined}
                        aria-label={`Questão ${indice + 1}${questaoRespondida(questao) ? " - respondida" : ""}`}
                        className={`quiz-step${questaoRespondida(questao) ? " quiz-step--respondida" : ""}${indice === indiceAtual ? " quiz-step--ativo" : ""}`}
                        disabled={enviandoRespostas}
                        key={questao.id}
                        onClick={() => irParaQuestao(indice)}
                        type="button"
                      >
                        {indice + 1}
                      </button>
                    ))}
                  </nav>
                </div>
                <div className="quiz-cabecalho__acoes">
                  {tempoRestanteSegundos !== null ? (
                    <span
                      className={`quiz-cronometro${tempoRestanteSegundos <= 60 ? " quiz-cronometro--urgente" : ""}`}
                      title="Tempo restante"
                    >
                      <TbClock aria-hidden="true" size={16} /> {formatarTempoRestante(tempoRestanteSegundos)}
                    </span>
                  ) : null}
                  <Botao
                    disabled={enviandoRespostas}
                    onClick={tentarFecharExecucao}
                    tamanho="pequeno"
                    type="button"
                    variante="perigo"
                  >
                    <TbX aria-hidden="true" size={15} /> Sair
                  </Botao>
                </div>
              </header>

              {mensagem.message ? <InlineMessage tone={mensagem.tone}>{mensagem.message}</InlineMessage> : null}

              {erroEnvioCodigo === "AVALIACAO_ALTERADA" ? (
                <Botao onClick={() => abrirExecucaoAvaliacao(avaliacaoEmExecucao)} tamanho="pequeno" type="button" variante="secundario">
                  <TbRefresh aria-hidden="true" size={15} /> Abrir de novo
                </Botao>
              ) : null}

              {questaoAtual ? (
                <form className="quiz-corpo" id="quiz-form-execucao" onSubmit={enviarRespostas}>
                  {questaoAtual.contexto ? (
                    <section className="quiz-apoio">
                      <button aria-expanded={apoioAberto} className="quiz-apoio__toggle" onClick={() => setApoioAberto((atual) => !atual)} type="button">
                        <span>Contexto de apoio</span>
                        <span aria-hidden="true">{apoioAberto ? <TbChevronUp size={14} /> : <TbChevronDown size={14} />}</span>
                      </button>
                      {apoioAberto ? (
                        <div className="quiz-apoio__conteudo">
                          <p>{questaoAtual.contexto}</p>
                        </div>
                      ) : null}
                    </section>
                  ) : null}

                  <section className="quiz-enunciado">
                    <h3 className="quiz-enunciado__titulo">Questão {questaoAtual.ordem} - {normalizeQuestionType(questaoAtual.tipoQuestao)} - {formatScore(questaoAtual.pontos)} ponto(s)</h3>
                    <div className="quiz-enunciado__texto">
                      <p>{questaoAtual.enunciado}</p>
                    </div>
                  </section>

                  {questaoAtual.anexos?.length > 0 ? (
                    <section className="quiz-anexos">
                      {questaoAtual.anexos.map((anexo) =>
                        anexo.tipoAnexo === "Imagem" ? (
                          <figure className="quiz-anexo-imagem" key={anexo.id}>
                            <img alt={anexo.titulo} src={resolverUrlArquivo(anexo.arquivoUrl)} />
                            <figcaption>{anexo.titulo}</figcaption>
                          </figure>
                        ) : (
                          <a
                            className="quiz-anexo-arquivo"
                            href={resolverUrlArquivo(anexo.arquivoUrl)}
                            key={anexo.id}
                            rel="noreferrer"
                            target="_blank"
                          >
                            {anexo.titulo}
                          </a>
                        )
                      )}
                    </section>
                  ) : null}

                  {Number(questaoAtual.tipoQuestao) === 3 ? (
                    <div className="campo">
                      <label className="campo__rotulo" htmlFor={`resposta-${questaoAtual.id}`}>Resposta</label>
                      <textarea
                        className="campo__entrada"
                        disabled={enviandoRespostas}
                        id={`resposta-${questaoAtual.id}`}
                        onChange={(event) => atualizarRespostaTexto(questaoAtual.id, event.target.value)}
                        placeholder="Digite sua resposta."
                        value={respostas[questaoAtual.id]?.respostaTexto || ""}
                      />
                    </div>
                  ) : (
                    <>
                      {Number(questaoAtual.tipoQuestao) === 4 && questaoAtual.afirmativas?.length > 0 ? (
                        <ol className="quiz-afirmativas">
                          {questaoAtual.afirmativas.map((afirmativa) => (
                            <li className="quiz-afirmativas__item" key={afirmativa.id}>
                              <strong>{afirmativa.numero}.</strong> {afirmativa.texto}
                            </li>
                          ))}
                        </ol>
                      ) : null}
                      <fieldset className="quiz-alternativas" disabled={enviandoRespostas}>
                        <legend className="visualmente-oculto">Alternativas da questão {indiceAtual + 1}</legend>
                        {questaoAtual.alternativas.map((alternativa) => (
                        <button
                          aria-pressed={respostas[questaoAtual.id]?.alternativaId === alternativa.id}
                          className={`quiz-alternativa${respostas[questaoAtual.id]?.alternativaId === alternativa.id ? " quiz-alternativa--selecionada" : ""}`}
                          key={alternativa.id}
                          onClick={() => atualizarAlternativa(questaoAtual.id, alternativa.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className="quiz-alternativa__letra">{alternativa.letra}</span>
                          <span className="quiz-alternativa__texto">{alternativa.texto}</span>
                        </button>
                      ))}
                      </fieldset>
                    </>
                  )}
                </form>
              ) : null}
            </>
          )}
        </Modal>
        {confirmandoSaida ? (() => {
          const totalRespondidas = questoes.filter(questaoRespondida).length;
          const nomeAtividade = ehQuizExecucao ? "quiz" : "avaliacao";
          const acaoEnvio = ehQuizExecucao ? "Confirmar" : "Enviar avaliação";

          return (
            <Modal
              onFechar={() => setConfirmandoSaida(false)}
              titulo="Sair sem finalizar?"
              rodape={
                <footer className="modal-rodape">
                  <Botao
                    className="linha-icone-texto"
                    onClick={fecharExecucaoAvaliacao}
                    type="button"
                    variante="perigo"
                  >
                    <TbX aria-hidden="true" size={15} /> Sair do {nomeAtividade}
                  </Botao>
                  <Botao
                    className="linha-icone-texto"
                    onClick={() => setConfirmandoSaida(false)}
                    type="button"
                    variante="primario"
                  >
                    <TbPlayerPlay aria-hidden="true" size={15} /> Continuar {nomeAtividade}
                  </Botao>
                </footer>
              }
            >
              <p>
                {totalRespondidas === 0
                  ? `Você ainda não concluiu este ${nomeAtividade}. Deseja sair sem finalizar?`
                  : `Você já respondeu ${totalRespondidas} de ${questoes.length} questões. Suas respostas ficam salvas e você pode continuar depois, mas o ${nomeAtividade} só é enviado quando você clicar em "${acaoEnvio}". Deseja sair sem finalizar?`}
              </p>
            </Modal>
          );
        })() : null}
        {revisaoAberta && resultadoTentativa ? (
          <RevisaoTentativaAvaliacao
            avaliacaoId={avaliacaoEmExecucao.id}
            onFechar={() => setRevisaoAberta(false)}
            onSessionExpired={onSessionExpired}
            tentativaId={resultadoTentativa.id}
            tituloAvaliacao={avaliacaoEmExecucao.titulo}
          />
        ) : null}
        </>
        );
      })() : null}

      {revisaoDireta ? (
        <RevisaoTentativaAvaliacao
          avaliacaoId={revisaoDireta.avaliacaoId}
          onFechar={() => setRevisaoDireta(null)}
          onSessionExpired={onSessionExpired}
          tentativaId={revisaoDireta.tentativaId}
          tituloAvaliacao={revisaoDireta.titulo}
        />
      ) : null}
    </>
  );

  return {
    abrirConfirmacaoAvaliacao,
    abrirRevisaoTentativa,
    carregandoQuestoes,
    enviandoRespostas,
    mensagem,
    modaisExecucaoAvaliacao: modais,
    setMensagem
  };
}

/* Mesmo fluxo/padrao visual da tela de Avaliacoes do professor (cursos em
   card -> accordion de avaliacoes do curso, sem hierarquia de modulos), so que
   com as acoes do aluno (Realizar avaliacao) em vez das de gerenciamento. Ver
   SecaoAvaliacoesProfessor.jsx para o padrao original. Avaliacoes ja vem
   pre-filtradas pra turmas aprovadas do aluno (endpoint /Avaliacoes/aluno). */
export function SecaoAvaliacoesAluno({ avaliacoes, cursoIdSelecionado = null, cursos = [], matriculas = [], onNavigate, onRefresh, onSessionExpired }) {
  const { porCursoId: statusCertificadoPorCursoId } = useStatusCertificados(onSessionExpired);
  const assistente = useAssistenteChatbotOpcional();
  const { abrirConfirmacaoAvaliacao, carregandoQuestoes, enviandoRespostas, mensagem, modaisExecucaoAvaliacao } = useExecucaoAvaliacao({
    onRefresh,
    onSessionExpired
  });
  const [avaliacaoAbertaId, setAvaliacaoAbertaId] = useState(null);
  // Tentativa extra paga (30/11): avaliacao com a confirmacao de compra aberta.
  const [avaliacaoParaTentativaExtra, setAvaliacaoParaTentativaExtra] = useState(null);
  const { mostrarToast } = useToast();

  const cursoPorId = useMemo(() => mapById(cursos), [cursos]);
  // Abas Em andamento | Encerrados (01/12): a matrícula aprovada do curso diz
  // se o certificado foi emitido. Com mais de uma, vale a que tem certificado.
  const matriculaPorCursoId = useMemo(() => {
    const porCurso = new Map();
    matriculas
      .filter((matricula) => normalizeStatus(matricula.status) === "Aprovada")
      .forEach((matricula) => {
        const atual = porCurso.get(Number(matricula.cursoId));
        if (!atual || abaAlunoDoCurso(matricula) === "encerrados") porCurso.set(Number(matricula.cursoId), matricula);
      });
    return porCurso;
  }, [matriculas]);

  const cursosComAvaliacao = useMemo(() => {
    const agrupados = new Map();
    avaliacoes.forEach((avaliacao) => {
      // Quiz (tipoAvaliacao === 1) nao e avaliacao formal — fica exclusivo da
      // trilha de Conteudos, nao entra aqui.
      if (!avaliacao.cursoId || Number(avaliacao.tipoAvaliacao) === 1) {
        return;
      }

      const atual = agrupados.get(avaliacao.cursoId) || {
        cursoId: avaliacao.cursoId,
        cursoTitulo: avaliacao.cursoTitulo || cursoPorId.get(avaliacao.cursoId)?.titulo || `Curso #${avaliacao.cursoId}`,
        total: 0,
        disponiveis: 0
      };

      atual.total += 1;
      if (obterDisponibilidadeAvaliacao(avaliacao).podeRealizar) {
        atual.disponiveis += 1;
      }

      agrupados.set(avaliacao.cursoId, atual);
    });

    return [...agrupados.values()].sort((left, right) => left.cursoTitulo.localeCompare(right.cursoTitulo, "pt-BR"));
  }, [avaliacoes, cursoPorId]);

  const cursoAtivo = useMemo(
    () => (cursoIdSelecionado ? cursosComAvaliacao.find((entrada) => entrada.cursoId === cursoIdSelecionado) || null : null),
    [cursoIdSelecionado, cursosComAvaliacao]
  );

  const avaliacoesDoCursoAtivo = useMemo(
    () =>
      cursoAtivo
        ? [...avaliacoes]
            .filter(
              (avaliacao) => avaliacao.cursoId === cursoAtivo.cursoId && Number(avaliacao.tipoAvaliacao) !== 1
            )
            .sort((left, right) => (left.titulo || "").localeCompare(right.titulo || "", "pt-BR"))
        : [],
    [avaliacoes, cursoAtivo]
  );

  // Resumo do cartao do curso: respondidas (ao menos uma tentativa) na barra;
  // media das melhores notas corrigidas (decisao F1) entre as que tem nota;
  // "proxima" = 1a disponivel ainda sem nenhuma tentativa. Refazer nao vai
  // para a faixa (pedido de 28/11): quem ainda tem tentativa liberada ganha
  // um selo na propria linha da avaliacao (ListaAvaliacoesAluno).
  const resumoAvaliacoes = useMemo(() => {
    const notas = avaliacoesDoCursoAtivo
      .map((avaliacao) => avaliacao.melhorNota)
      .filter((nota) => nota !== null && nota !== undefined);
    const disponiveis = avaliacoesDoCursoAtivo.filter((avaliacao) => obterDisponibilidadeAvaliacao(avaliacao).podeRealizar);

    return {
      total: avaliacoesDoCursoAtivo.length,
      respondidas: avaliacoesDoCursoAtivo.filter((avaliacao) => Number(avaliacao.tentativasRealizadas || 0) > 0).length,
      disponiveis: disponiveis.length,
      media: notas.length ? formatScore(notas.reduce((total, nota) => total + Number(nota), 0) / notas.length) : "—",
      proxima: disponiveis.find((avaliacao) => Number(avaliacao.tentativasRealizadas || 0) === 0) || null
    };
  }, [avaliacoesDoCursoAtivo]);

  function abrirCurso(cursoId) {
    setAvaliacaoAbertaId(null);
    onNavigate?.(`/app/avaliacoes/${cursoId}`);
  }

  function voltarParaCursos() {
    onNavigate?.("/app/avaliacoes");
  }

  function alternarAvaliacao(avaliacaoId) {
    setAvaliacaoAbertaId((atual) => (atual === avaliacaoId ? null : avaliacaoId));
  }

  return (
    <div className="tela-avaliacoes tela-avaliacoes-aluno">
      {!cursoAtivo ? (
        <GradeCursosProfessor
          abasAluno
          cursos={cursosComAvaliacao.map(({ cursoId, cursoTitulo, disponiveis, total }) => ({
            aba: abaAlunoDoCurso(matriculaPorCursoId.get(Number(cursoId))),
            curso: cursoPorId.get(cursoId) || { id: cursoId, titulo: cursoTitulo, descricao: "" },
            resumo: `${total} ${total === 1 ? "avaliação" : "avaliações"}`,
            rodapeEsquerda: `${disponiveis} ${disponiveis === 1 ? "disponível" : "disponíveis"}`,
            badge: disponiveis > 0 ? "Disponível" : "Sem pendências"
          }))}
          mensagemVazia="Quando um professor publicar uma avaliação para sua turma, ela aparecerá aqui."
          onSelecionar={abrirCurso}
        />
      ) : (
        <>
          <BotaoVoltar
            caminho={`Avaliações › ${cursoPorId.get(cursoAtivo.cursoId)?.titulo || cursoAtivo.cursoTitulo || "Curso"}`}
            destino="Avaliações"
            onClick={voltarParaCursos}
          />

          {/* Mesmo cabecalho de curso das outras telas (docs/
              TelaConteudosProfessor/PROMPT-agente-cabecalho-curso-5-telas.md,
              estendido a Avaliacoes do aluno em 28/11). */}
          <CartaoCursoModulo
            curso={{
              ...(cursoPorId.get(cursoAtivo.cursoId) || { titulo: cursoAtivo.cursoTitulo, imagemUrl: "" }),
              descricao: "Provas e exercícios do curso"
            }}
            kpis={[
              { id: "avaliacoes", icone: <TbTrophy aria-hidden="true" size={16} />, rotulo: "Avaliações", valor: resumoAvaliacoes.total },
              { id: "disponiveis", icone: <TbPlayerPlay aria-hidden="true" size={16} />, rotulo: "Disponíveis", valor: resumoAvaliacoes.disponiveis },
              { id: "media", icone: <TbAward aria-hidden="true" size={16} />, rotulo: "Média das notas", valor: resumoAvaliacoes.media }
            ]}
            legendaProgresso={`${resumoAvaliacoes.respondidas} de ${resumoAvaliacoes.total} respondida${resumoAvaliacoes.total === 1 ? "" : "s"}`}
            percentual={resumoAvaliacoes.total ? Math.round((resumoAvaliacoes.respondidas / resumoAvaliacoes.total) * 100) : 0}
            rotulo="Avaliações do curso"
            selo={
              resumoAvaliacoes.disponiveis > 0
                ? `${resumoAvaliacoes.disponiveis} disponíve${resumoAvaliacoes.disponiveis === 1 ? "l" : "is"}`
                : "Sem pendências"
            }
            seloVariante={resumoAvaliacoes.disponiveis > 0 ? "sucesso" : "neutro"}
            variante="medio"
          />

          {/* Sem avaliacao nova para responder, a faixa mostra a situacao do
              certificado (item 3 da auditoria de 28/11). */}
          {!resumoAvaliacoes.proxima ? (
            <FaixaSituacaoCertificado
              onFalarComSuporte={
                assistente
                  ? () =>
                      assistente.abrirChamadoNoAssistente(
                        `Minha nota final no curso ${cursoAtivo.cursoTitulo} ficou abaixo de 7,00 e não tenho mais tentativas. Quais são as opções?`
                      )
                  : null
              }
              onVerCertificado={onNavigate ? () => onNavigate("/app/certificados") : null}
              status={statusCertificadoPorCursoId.get(Number(cursoAtivo.cursoId)) || null}
              temTentativaLiberada={resumoAvaliacoes.disponiveis > 0}
            />
          ) : null}

          <FaixaAcoesCurso
            dica={
              resumoAvaliacoes.proxima ? (
                <>
                  <strong>Próximo passo:</strong> responda “{resumoAvaliacoes.proxima.titulo}”.
                </>
              ) : null
            }
          >
            {resumoAvaliacoes.proxima ? (
              <Botao
                className="linha-icone-texto"
                disabled={carregandoQuestoes || enviandoRespostas}
                onClick={() => abrirConfirmacaoAvaliacao(resumoAvaliacoes.proxima)}
                tamanho="pequeno"
                variante="primario"
              >
                <TbPlayerPlay aria-hidden="true" size="1rem" /> Iniciar avaliação
              </Botao>
            ) : null}
          </FaixaAcoesCurso>

          {mensagem.message ? <InlineMessage tone={mensagem.tone}>{mensagem.message}</InlineMessage> : null}

          <ListaAvaliacoesAluno
            avaliacaoAbertaId={avaliacaoAbertaId}
            avaliacoes={avaliacoesDoCursoAtivo}
            onAlternar={alternarAvaliacao}
            onComprarTentativaExtra={setAvaliacaoParaTentativaExtra}
            onRealizarAvaliacao={abrirConfirmacaoAvaliacao}
            processando={carregandoQuestoes || enviandoRespostas}
          />
        </>
      )}

      {avaliacaoParaTentativaExtra ? (
        <ModalCompraTentativaExtra
          avaliacao={avaliacaoParaTentativaExtra}
          onComprada={async () => {
            setAvaliacaoParaTentativaExtra(null);
            mostrarToast("Tentativa liberada. Boa prova!", "sucesso");
            await onRefresh?.();
          }}
          onFechar={() => setAvaliacaoParaTentativaExtra(null)}
          onSessionExpired={onSessionExpired}
        />
      ) : null}

      {modaisExecucaoAvaliacao}
    </div>
  );
}

// Corte de cor da nota na linha da avaliacao (pedido do usuario, 28/11).
const NOTA_MINIMA_APROVACAO_LINHA = 7;

// Miolo da linha da avaliacao (icone, "Avaliacao 01", titulo, nota colorida,
// status e "↻ N tentativas") - usado em Avaliacoes do aluno e na aba
// Avaliacoes do Progresso › curso (v3 de 29/11).
function InfoLinhaAvaliacaoAluno({ avaliacao, indice }) {
  const disponibilidade = obterDisponibilidadeAvaliacao(avaliacao);
  // "Em andamento" nao vem do backend; e so um rascunho local ainda valido.
  const emAndamento = disponibilidade.podeRealizar && Boolean(rascunhoAvaliacaoValido(avaliacao));
  const statusLabel = emAndamento ? "Em andamento" : disponibilidade.label;
  const ehQuiz = Number(avaliacao.tipoAvaliacao) === 1;
  // Vale a melhor tentativa corrigida (decisao F1 da auditoria de 26/11).
  const temNota = !ehQuiz && avaliacao.melhorNota !== null && avaliacao.melhorNota !== undefined;
  // Ja respondida, mas ainda com tentativa liberada (pedido de 28/11,
  // opcao A): "· ↻ N tentativas" no proprio texto cinza da linha.
  const tentativasLiberadas = Number(avaliacao.tentativasRestantes || 0);
  const mostrarTentativasLiberadas =
    disponibilidade.podeRealizar && Number(avaliacao.tentativasRealizadas || 0) > 0 && tentativasLiberadas > 0;

  return (
    <div className="conteudos-modulo__info">
      <span aria-hidden="true" className="conteudos-modulo__icone conteudos-modulo__icone--caixa">
        <TbTrophy size="1.15rem" />
      </span>
      <span className="conteudos-modulo__eyebrow">Avaliação {String(indice + 1).padStart(2, "0")}</span>
      <span className="conteudos-modulo__titulo">{avaliacao.titulo}</span>
      {temNota ? (
        // Nota na propria linha (pedido de 28/11): verde >= 7, vermelha < 7.
        <span
          className={`avaliacao-aluno__nota avaliacao-aluno__nota--${Number(avaliacao.melhorNota) >= NOTA_MINIMA_APROVACAO_LINHA ? "aprovada" : "abaixo"}`}
        >
          Nota {formatScore(avaliacao.melhorNota)}
        </span>
      ) : null}
      <span className="conteudos-modulo__contagem">
        {disponibilidade.label === "Concluída" && !emAndamento ? (
          // Check verde na avaliacao concluida (pedido de 28/11).
          <span className="avaliacao-aluno__concluida">
            <TbCircleCheck aria-hidden="true" size={14} /> {statusLabel}
          </span>
        ) : disponibilidade.label === "Reprovada" ? (
          <span className="avaliacao-aluno__reprovada">
            <TbX aria-hidden="true" size={14} /> {statusLabel}
          </span>
        ) : (
          statusLabel
        )}
        {mostrarTentativasLiberadas ? (
          <>
            {" · "}
            <span
              className="avaliacao-aluno__tentativas"
              title={`${tentativasLiberadas} tentativa${tentativasLiberadas === 1 ? " liberada" : "s liberadas"}`}
            >
              <TbRepeat aria-hidden="true" size={13} /> {tentativasLiberadas} tentativa{tentativasLiberadas === 1 ? "" : "s"}
            </span>
          </>
        ) : null}
      </span>
    </div>
  );
}

function ListaAvaliacoesAluno({ avaliacaoAbertaId, avaliacoes, onAlternar, onComprarTentativaExtra, onRealizarAvaliacao, processando }) {
  if (avaliacoes.length === 0) {
    return <p className="texto-vazio" role="status">Nenhuma avaliação cadastrada para este curso ainda.</p>;
  }

  return (
    <div className="atividades-curso__lista-modulos">
      {avaliacoes.map((avaliacao, indice) => {
        const aberta = avaliacaoAbertaId === avaliacao.id;
        const disponibilidade = obterDisponibilidadeAvaliacao(avaliacao);
        // "Em andamento" nao vem do backend (nao existe tentativa em aberto
        // la — ver nota em rascunhoAvaliacaoValido); e so um rascunho local
        // ainda valido pra essa avaliacao, com a mesma contagem de tentativas
        // que o servidor conhece agora.
        const emAndamento = disponibilidade.podeRealizar && Boolean(rascunhoAvaliacaoValido(avaliacao));
        const statusLabel = emAndamento ? "Em andamento" : disponibilidade.label;
        const statusTone = emAndamento ? "info" : disponibilidade.tone;
        const idDetalhe = `avaliacao-aluno-detalhe-${avaliacao.id}`;
        const ehQuiz = Number(avaliacao.tipoAvaliacao) === 1;
        // Vale a melhor tentativa corrigida (decisao F1 da auditoria de 26/11).
        const temNota = !ehQuiz && avaliacao.melhorNota !== null && avaliacao.melhorNota !== undefined;
        return (
          <section className="conteudos-modulo conteudos-modulo--cartao" key={avaliacao.id}>
            <header className="conteudos-modulo__cabecalho">
              <h3 className="conteudos-modulo__cabecalho-wrapper">
                <button
                  aria-controls={idDetalhe}
                  aria-expanded={aberta}
                  className="conteudos-modulo__toggle"
                  onClick={() => onAlternar(avaliacao.id)}
                  type="button"
                >
                  <InfoLinhaAvaliacaoAluno avaliacao={avaliacao} indice={indice} />
                  <TbChevronDown
                    aria-hidden="true"
                    className={`conteudos-modulo__chevron${aberta ? " conteudos-modulo__chevron--aberto" : ""}`}
                    size="1.1rem"
                  />
                </button>
              </h3>
            </header>

            <AnimatePresence initial={false}>
              {aberta ? (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="conteudos-modulo__corpo"
                  exit={{ height: 0, opacity: 0 }}
                  id={idDetalhe}
                  initial={{ height: 0, opacity: 0 }}
                  key={`detalhe-avaliacao-aluno-${avaliacao.id}`}
                  style={{ overflow: "hidden" }}
                  transition={{ duration: 0.24, ease: "easeInOut" }}
                >
                  <dl className="conteudos-modulo__lista lista-detalhes lista-detalhes--inline lista-detalhes--metricas">
                    <div className="lista-detalhes__item">
                      <dt>
                        {disponibilidade.podeRealizar ? (
                          <TbCircleCheck aria-hidden="true" size={15} />
                        ) : (
                          <TbLock aria-hidden="true" size={15} />
                        )}{" "}
                        Status
                      </dt>
                      <dd><StatusPill tone={statusTone}>{statusLabel}</StatusPill></dd>
                    </div>
                    <div className="lista-detalhes__item">
                      <dt><TbHelpCircle aria-hidden="true" size={15} /> Questões</dt>
                      <dd>{avaliacao.totalQuestoes || 0}</dd>
                    </div>
                    <div className="lista-detalhes__item">
                      <dt><TbRepeat aria-hidden="true" size={15} /> Tentativas</dt>
                      <dd>{avaliacao.tentativasRealizadas || 0}/{avaliacao.tentativasPermitidas || 1}</dd>
                    </div>
                    {ehQuiz ? (
                      <div className="lista-detalhes__item">
                        <dt><TbTrophy aria-hidden="true" size={15} /> Tipo</dt>
                        <dd>Quiz - formativo, sem nota</dd>
                      </div>
                    ) : (
                      <div className="lista-detalhes__item">
                        <dt><TbAward aria-hidden="true" size={15} /> Sua nota</dt>
                        <dd>{temNota ? `${formatScore(avaliacao.melhorNota)} de 10` : "—"}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="atividades-curso__acoes-aluno">
                    {disponibilidade.podeRealizar ? (
                      <Botao
                        className="atividades-curso__botao-iniciar"
                        disabled={processando}
                        onClick={() => onRealizarAvaliacao(avaliacao)}
                        tamanho="pequeno"
                        variante="primario"
                      >
                        <TbPlayerPlay aria-hidden="true" size={14} />
                        {emAndamento ? "Continuar avaliação" : "Iniciar avaliação"}
                      </Botao>
                    ) : avaliacao.reprovada ? (
                      <AvisoReprovadaTentativaExtra avaliacao={avaliacao} onComprar={onComprarTentativaExtra} />
                    ) : (
                      <>
                        <span className="cartao-avaliacao__bloqueado-info">{disponibilidade.mensagem}</span>
                        <AtalhoAssistente
                          pergunta={`Por que não consigo fazer ${avaliacao.titulo}${avaliacao.cursoTitulo ? ` de ${avaliacao.cursoTitulo}` : ""}?`}
                        />
                      </>
                    )}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>
        );
      })}
    </div>
  );
}

const CHAVE_ABA_CURSOS_ALUNO = "coderyse:aba-cursos-aluno";
const ABAS_CURSOS_ALUNO = [
  { id: "andamento", rotulo: "Em andamento", vazio: "Nenhum curso em andamento." },
  { id: "encerrados", rotulo: "Encerrados", vazio: "Nenhum curso encerrado ainda. Os cursos com certificado emitido aparecem aqui." }
];

export function SecaoConteudosAluno({
  avaliacoes = [],
  conteudos,
  cursoIdSelecionado = null,
  cursos = [],
  matriculaIdsComPagamentoPendente = EMPTY_SET,
  matriculas,
  moduloIdSelecionado = null,
  modulos = [],
  onNavigate,
  onRefresh,
  onSessionExpired,
  progressos = {},
  turmas = []
}) {
  const { mostrarToast } = useToast();
  const { porCursoId: statusCertificadoPorCursoId } = useStatusCertificados(onSessionExpired);
  const { abrirConfirmacaoAvaliacao, abrirRevisaoTentativa, carregandoQuestoes, enviandoRespostas, mensagem: mensagemQuiz, modaisExecucaoAvaliacao } = useExecucaoAvaliacao({
    onRefresh,
    onSessionExpired
  });
  const [conteudoProcessando, setConteudoProcessando] = useState(null);
  const [conteudosConcluidosLocais, setConteudosConcluidosLocais] = useState(() => new Set());
  const [itemDestaque, setItemDestaque] = useState(null);
  // Abas Em andamento | Encerrados (auditoria de 01/12, item 1); a aba fica
  // guardada na sessao para o "Voltar" de dentro do curso cair nela.
  const [abaCursosAluno, setAbaCursosAluno] = useState(() => {
    try {
      return sessionStorage.getItem(CHAVE_ABA_CURSOS_ALUNO) === "encerrados" ? "encerrados" : "andamento";
    } catch {
      return "andamento";
    }
  });
  const cursoPorId = useMemo(() => mapById(cursos), [cursos]);
  const turmaPorId = useMemo(() => mapById(turmas), [turmas]);
  const moduloPorId = useMemo(() => mapById(modulos), [modulos]);
  const modulosPorCursoId = useMemo(() => agruparModulosPorCurso(modulos), [modulos]);

  const matriculasAprovadas = useMemo(
    () =>
      [...matriculas]
        .filter(
          (matricula) =>
            normalizeStatus(matricula.status) === "Aprovada" && !matriculaIdsComPagamentoPendente.has(matricula.id)
        )
        .sort((matriculaA, matriculaB) => {
          const tituloCursoA = obterTituloCursoMatricula(matriculaA, cursoPorId);
          const tituloCursoB = obterTituloCursoMatricula(matriculaB, cursoPorId);
          const comparacaoCurso = tituloCursoA.localeCompare(tituloCursoB, "pt-BR");

          if (comparacaoCurso !== 0) {
            return comparacaoCurso;
          }

          return obterNomeTurmaMatricula(matriculaA, turmaPorId).localeCompare(obterNomeTurmaMatricula(matriculaB, turmaPorId), "pt-BR");
        }),
    [cursoPorId, matriculaIdsComPagamentoPendente, matriculas, turmaPorId]
  );

  const progressosConteudos = progressos.conteudos || [];

  const progressoConteudoPorConteudoId = useMemo(
    () => new Map(progressosConteudos.map((progresso) => [progresso.conteudoDidaticoId, progresso])),
    [progressosConteudos]
  );

  // Fonte de verdade do progresso de modulo/curso e o backend
  // (ProgressoAlunoService.RecalcularModuloAsync/RecalcularCursoAsync), que
  // pondera quiz junto com conteudo via PesoProgresso e so conta o quiz
  // apos envio valido (todas as questoes respondidas) - nunca por abrir o
  // modal ou navegar entre questoes. Mesmo padrao de SecaoCursosAluno.
  const progressoCursoPorMatricula = useMemo(
    () => new Map((progressos.cursos || []).map((progresso) => [progresso.matriculaId, progresso])),
    [progressos.cursos]
  );
  const progressoModuloPorChave = useMemo(
    () => new Map((progressos.modulos || []).map((progresso) => [`${progresso.matriculaId}-${progresso.moduloId}`, progresso])),
    [progressos.modulos]
  );

  useEffect(() => {
    const idsConteudosVisiveis = new Set(conteudos.map((conteudo) => conteudo.id));

    setConteudosConcluidosLocais((atuais) => {
      const proximos = new Set([...atuais].filter((conteudoId) => idsConteudosVisiveis.has(conteudoId)));
      return proximos.size === atuais.size ? atuais : proximos;
    });
  }, [conteudos]);

  const conteudosOrdenados = useMemo(
    () =>
      [...conteudos].sort((conteudoA, conteudoB) => {
        const tituloCursoA = conteudoA.cursoTitulo || "";
        const tituloCursoB = conteudoB.cursoTitulo || "";
        const comparacaoCurso = tituloCursoA.localeCompare(tituloCursoB, "pt-BR");

        if (comparacaoCurso !== 0) {
          return comparacaoCurso;
        }

        const comparacaoTurma = (conteudoA.turmaNome || "").localeCompare(conteudoB.turmaNome || "", "pt-BR");
        if (comparacaoTurma !== 0) {
          return comparacaoTurma;
        }

        const comparacaoModulo = (conteudoA.moduloTitulo || "").localeCompare(conteudoB.moduloTitulo || "", "pt-BR");
        if (comparacaoModulo !== 0) {
          return comparacaoModulo;
        }

        if ((conteudoA.ordemExibicao ?? 0) !== (conteudoB.ordemExibicao ?? 0)) {
          return (conteudoA.ordemExibicao ?? 0) - (conteudoB.ordemExibicao ?? 0);
        }

        return (conteudoA.titulo || "").localeCompare(conteudoB.titulo || "", "pt-BR");
      }),
    [conteudos]
  );
  const gruposConteudosPorCurso = useMemo(() => {
    const cursosMapeados = new Map();

    function garantirCurso(cursoId, tituloCurso, chaveAlternativa = "") {
      const chaveCurso = cursoId || `curso-${tituloCurso || chaveAlternativa || "sem-curso"}`;
      const acentoCurso = obterAcentoAcademico(chaveCurso);
      const curso = cursosMapeados.get(chaveCurso) || {
        id: chaveCurso,
        acento: acentoCurso,
        titulo: tituloCurso || (cursoId ? `Curso #${cursoId}` : "Curso sem título"),
        imagemUrl: cursoPorId.get(cursoId)?.imagemUrl || "",
        descricao: cursoPorId.get(cursoId)?.descricao || "",
        modeloCurso: cursoPorId.get(cursoId)?.modeloCurso ?? null,
        notaFinal: null,
        turmas: new Set(),
        modulos: new Map(),
        totalConteudos: 0,
        concluidos: 0,
        matriculaId: null,
        certificadoEmitidoEm: null,
        certificadoRevogadoEm: null
      };

      cursosMapeados.set(chaveCurso, curso);
      return curso;
    }

    function garantirModulo(curso, moduloId, tituloModulo, dataCriacao = null) {
      const chaveModulo = moduloId || `modulo-${tituloModulo || "sem-modulo"}`;
      const acentoModulo = obterAcentoAcademicoPorIndice(curso.acento.indice + curso.modulos.size + 1);
      const modulo = curso.modulos.get(chaveModulo) || {
        id: chaveModulo,
        acento: acentoModulo,
        titulo: tituloModulo || (moduloId ? `Módulo #${moduloId}` : "Módulo sem título"),
        dataCriacao,
        conteudos: [],
        concluidos: 0,
        quizzes: []
      };

      if (!modulo.dataCriacao && dataCriacao) {
        modulo.dataCriacao = dataCriacao;
      }

      curso.modulos.set(chaveModulo, modulo);
      return modulo;
    }

    matriculasAprovadas.forEach((matricula) => {
      const cursoId = Number(matricula.cursoId);
      const curso = garantirCurso(cursoId, obterTituloCursoMatricula(matricula, cursoPorId), `matricula-${matricula.id}`);
      curso.matriculaId = matricula.id;
      curso.certificadoEmitidoEm = matricula.certificadoEmitidoEm || null;
      curso.certificadoRevogadoEm = matricula.certificadoRevogadoEm || null;
      curso.notaFinal = matricula.notaFinal ?? null;
      curso.turmas.add(obterNomeTurmaMatricula(matricula, turmaPorId));

      (modulosPorCursoId.get(cursoId) || []).forEach((modulo) => {
        garantirModulo(curso, Number(modulo.id), modulo.titulo, modulo.dataCriacao);
      });
    });

    conteudosOrdenados.forEach((conteudo) => {
      const cursoId = Number(conteudo.cursoId);
      const curso = garantirCurso(cursoId, conteudo.cursoTitulo || cursoPorId.get(cursoId)?.titulo, conteudo.turmaNome);
      const moduloId = Number(conteudo.moduloId);
      const moduloReferencia = moduloPorId.get(moduloId);
      const modulo = garantirModulo(curso, moduloId, conteudo.moduloTitulo || moduloReferencia?.titulo, moduloReferencia?.dataCriacao);
      const progressoConteudo = progressoConteudoPorConteudoId.get(conteudo.id);
      const concluido = conteudosConcluidosLocais.has(conteudo.id) || estaConcluido(progressoConteudo);
      const progressoPercentual = concluido ? 100 : Number(progressoConteudo?.percentualConclusao || 0);
      const statusProgresso = concluido ? 3 : progressoConteudo?.statusProgresso || 1;

      curso.turmas.add(conteudo.turmaNome || turmaPorId.get(Number(conteudo.turmaId))?.nomeTurma || `Turma #${conteudo.turmaId}`);
      curso.totalConteudos += 1;
      curso.concluidos += concluido ? 1 : 0;

      modulo.concluidos += concluido ? 1 : 0;
      modulo.conteudos.push({
        ...conteudo,
        concluido,
        progressoConteudo,
        progressoPercentual,
        statusProgresso,
        quizzes: []
      });

      curso.modulos.set(modulo.id, modulo);
    });

    avaliacoes
      .filter((avaliacao) => Number(avaliacao.tipoAvaliacao) === 1)
      .forEach((avaliacao) => {
        const cursoId = Number(avaliacao.cursoId);
        const curso = cursosMapeados.get(cursoId);
        if (!curso) {
          return;
        }

        const moduloId = Number(avaliacao.moduloId);
        const modulo = curso.modulos.get(moduloId);
        if (!modulo) {
          return;
        }

        const material = avaliacao.conteudoDidaticoId
          ? modulo.conteudos.find((conteudo) => conteudo.id === avaliacao.conteudoDidaticoId)
          : null;

        if (material) {
          material.quizzes.push(avaliacao);
        } else {
          modulo.quizzes.push(avaliacao);
        }
      });

    return [...cursosMapeados.values()].map((curso) => {
      const progressoCurso = curso.matriculaId != null ? progressoCursoPorMatricula.get(curso.matriculaId) : null;

      const modulos = [...curso.modulos.values()]
        .map((modulo) => {
          const progressoModulo =
            curso.matriculaId != null ? progressoModuloPorChave.get(`${curso.matriculaId}-${modulo.id}`) : null;

          return {
            ...modulo,
            progresso:
              progressoModulo?.percentualConclusao ??
              (modulo.conteudos.length ? (modulo.concluidos / modulo.conteudos.length) * 100 : 0),
            // Com progresso real do backend, "concluido" tambem considera o(s)
            // quiz(zes) do modulo (PesoProgresso) - nao so os conteudos, que e
            // o unico criterio quando ainda nao ha registro de progresso.
            concluido: progressoModulo ? estaConcluido(progressoModulo) : modulo.concluidos === modulo.conteudos.length
          };
        })
        .sort((moduloA, moduloB) => {
          const dataA = timestampFromApiDate(moduloA.dataCriacao);
          const dataB = timestampFromApiDate(moduloB.dataCriacao);

          if (dataA !== dataB) {
            return dataA - dataB;
          }

          return (moduloA.titulo || "").localeCompare(moduloB.titulo || "", "pt-BR");
        });

      return {
        ...curso,
        turmas: [...curso.turmas].filter(Boolean).sort((left, right) => left.localeCompare(right, "pt-BR")),
        progresso:
          progressoCurso?.percentualConclusao ?? (curso.totalConteudos ? (curso.concluidos / curso.totalConteudos) * 100 : 0),
        modulos
      };
    });
  }, [
    avaliacoes,
    conteudosConcluidosLocais,
    conteudosOrdenados,
    cursoPorId,
    matriculasAprovadas,
    moduloPorId,
    modulosPorCursoId,
    progressoConteudoPorConteudoId,
    progressoCursoPorMatricula,
    progressoModuloPorChave,
    turmaPorId
  ]);

  const cursoAtivo = cursoIdSelecionado
    ? gruposConteudosPorCurso.find((curso) => curso.id === cursoIdSelecionado) || null
    : null;
  const cursoNaoEncontrado = Boolean(cursoIdSelecionado) && gruposConteudosPorCurso.length > 0 && !cursoAtivo;

  // Mesma regra de bloqueio do acordeao de antes (modulo so libera quando o
  // anterior estiver 100% concluido) - calculada uma vez aqui pra alimentar
  // tanto os cartoes de modulo (TelaCursoAluno) quanto a validacao de
  // moduloIdSelecionado abaixo (docs/historico/TelaConteudosAlunos/PROMPT-agente-
  // trilha-aluno-modulo-em-tela-propria.md).
  const modulosComEstadoCursoAtivo = useMemo(() => {
    if (!cursoAtivo) {
      return [];
    }

    const modulosVisiveis = cursoAtivo.modulos.filter((modulo) => modulo.conteudos.length > 0 || modulo.quizzes.length > 0);
    return modulosVisiveis.map((modulo, indice) => {
      const anterior = modulosVisiveis[indice - 1];
      const bloqueado = Boolean(anterior) && anterior.concluidos < anterior.conteudos.length;
      return { modulo, indice, bloqueado, concluido: !bloqueado && modulo.concluido };
    });
  }, [cursoAtivo]);

  const moduloAtivoComEstado = moduloIdSelecionado
    ? modulosComEstadoCursoAtivo.find((item) => item.modulo.id === moduloIdSelecionado) || null
    : null;

  // So avaliacoes formais (Prova/Exercicio, tipoAvaliacao !== 1) contam aqui -
  // quizzes (tipoAvaliacao === 1) sao atividade formativa e nao liberam nem
  // contabilizam a avaliacao que vale nota/certificado (ver regra de negocio
  // em AvaliacaoService.AvaliacaoLiberadaPorProgresso, backend).
  const avaliacaoLiberadaCursoAtivo = useMemo(() => {
    if (!cursoAtivo) {
      return null;
    }

    return (
      avaliacoes.find(
        (avaliacao) =>
          Number(avaliacao.tipoAvaliacao) !== 1 &&
          Number(avaliacao.cursoId) === cursoAtivo.id &&
          obterDisponibilidadeAvaliacao(avaliacao).podeRealizar
      ) || null
    );
  }, [avaliacoes, cursoAtivo]);

  function abrirListaConteudos() {
    onNavigate?.("/app/conteudos");
  }

  function abrirCurso(cursoId) {
    onNavigate?.(`/app/conteudos/${cursoId}`);
  }

  function abrirModulo(moduloId) {
    onNavigate?.(`/app/conteudos/${cursoAtivo.id}/modulos/${moduloId}`);
  }

  // "▶ Continuar: {proximo item}" (item 2 do prompt): guarda qual item deve
  // abrir/ser destacado assim que a tela do modulo montar - TelaCursoAluno e
  // TelaModuloGestaoAluno vivem na mesma arvore (so trocam de visao via
  // moduloIdSelecionado), entao um estado local aqui basta, sem precisar de
  // parametro novo na URL.
  function continuarParaProximoItem(proximoItem) {
    setItemDestaque({
      moduloId: proximoItem.modulo.id,
      itemId: proximoItem.tipo === "material" ? `material-${proximoItem.item.id}` : `quiz-${proximoItem.item.id}`
    });
    abrirModulo(proximoItem.modulo.id);
  }

  // moduloIdSelecionado que nao existe no curso OU que ainda esta bloqueado
  // (ordem de modulos) volta pra tela do curso - mesmo padrao do Professor/
  // Coordenador (SecaoConteudosProfessor.jsx/PainelCursoGestao.jsx).
  useEffect(() => {
    if (!cursoAtivo || !moduloIdSelecionado || (moduloAtivoComEstado && !moduloAtivoComEstado.bloqueado)) {
      return;
    }

    onNavigate?.(`/app/conteudos/${cursoAtivo.id}`, { replace: true });
  }, [cursoAtivo, moduloAtivoComEstado, moduloIdSelecionado, onNavigate]);

  async function marcarConteudoConcluido(conteudoId) {
    try {
      setConteudoProcessando(conteudoId);

      await apiRequest(`/Progressos/conteudos/${conteudoId}/concluir`, { method: "PUT" });
      setConteudosConcluidosLocais((atuais) => {
        const proximos = new Set(atuais);
        proximos.add(conteudoId);
        return proximos;
      });
      mostrarToast("Conteúdo marcado como concluído.", "sucesso");
      onRefresh?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }

      mostrarToast(err.message || "Não foi possível atualizar o progresso.", "erro");
    } finally {
      setConteudoProcessando(null);
    }
  }

  const moduloValido = moduloAtivoComEstado && !moduloAtivoComEstado.bloqueado ? moduloAtivoComEstado : null;

  return (
    <div className="tela-conteudos-aluno">
      {mensagemQuiz.message ? <InlineMessage tone={mensagemQuiz.tone}>{mensagemQuiz.message}</InlineMessage> : null}

      {gruposConteudosPorCurso.length === 0 ? (
        <EmptyState message="Quando uma inscrição for aprovada, os cursos e módulos da sua trilha aparecerão aqui." />
      ) : cursoNaoEncontrado ? (
        <EmptyState message="Este curso não foi encontrado na sua trilha. Volte para Cursos e escolha outro." />
      ) : cursoAtivo && moduloValido ? (
        <TelaModuloGestaoAluno
          conteudoProcessando={conteudoProcessando}
          curso={cursoAtivo}
          itemDestaqueId={itemDestaque?.moduloId === moduloValido.modulo.id ? itemDestaque.itemId : null}
          key={`${cursoAtivo.id}-${moduloValido.modulo.id}`}
          modulo={moduloValido.modulo}
          moduloIndice={moduloValido.indice}
          onAbrirRevisao={abrirRevisaoTentativa}
          onConcluir={marcarConteudoConcluido}
          onConsumirDestaque={() => setItemDestaque(null)}
          onIniciarQuiz={abrirConfirmacaoAvaliacao}
          onNavigate={onNavigate}
          quizIndisponivel={carregandoQuestoes || enviandoRespostas}
        />
      ) : cursoAtivo ? (
        <TelaCursoAluno
          avaliacaoLiberada={avaliacaoLiberadaCursoAtivo}
          curso={cursoAtivo}
          key={cursoAtivo.id}
          modulosComEstado={modulosComEstadoCursoAtivo}
          onAbrirModulo={onNavigate ? abrirModulo : null}
          onContinuar={onNavigate ? continuarParaProximoItem : null}
          onIrParaAvaliacao={onNavigate ? () => onNavigate(`/app/avaliacoes/${cursoAtivo.id}`) : null}
          onVerCertificado={onNavigate ? () => onNavigate("/app/certificados") : null}
          onVoltarConteudos={onNavigate ? abrirListaConteudos : null}
          statusCertificado={statusCertificadoPorCursoId.get(Number(cursoAtivo.id)) || null}
          temTentativaLiberada={avaliacoes.some(
            (avaliacao) =>
              Number(avaliacao.cursoId) === Number(cursoAtivo.id) &&
              Number(avaliacao.tipoAvaliacao) !== 1 &&
              obterDisponibilidadeAvaliacao(avaliacao).podeRealizar
          )}
        />
      ) : (
        <>
          <div className="linha-abas-status">
            <nav aria-label="Situação dos cursos" className="abas-matriculas" role="tablist">
              {ABAS_CURSOS_ALUNO.map((item) => (
                <button
                  aria-selected={abaCursosAluno === item.id}
                  className={`abas-matriculas__aba${abaCursosAluno === item.id ? " abas-matriculas__aba--ativa" : ""}`}
                  key={item.id}
                  onClick={() => {
                    setAbaCursosAluno(item.id);
                    try {
                      sessionStorage.setItem(CHAVE_ABA_CURSOS_ALUNO, item.id);
                    } catch {
                      // sem sessionStorage: a aba so nao fica guardada
                    }
                  }}
                  role="tab"
                  type="button"
                >
                  {item.rotulo}{" "}
                  <span className="abas-matriculas__contagem">
                    {gruposConteudosPorCurso.filter((curso) => abaAlunoDoCurso(curso) === item.id).length}
                  </span>
                </button>
              ))}
            </nav>
          </div>
          {gruposConteudosPorCurso.some((curso) => abaAlunoDoCurso(curso) === abaCursosAluno) ? (
            <ul aria-label="Cursos ativos" className="catalogo-grade" role="list">
              {gruposConteudosPorCurso
                .filter((curso) => abaAlunoDoCurso(curso) === abaCursosAluno)
                .map((curso) => (
                  <CartaoCursoMatricula
                    compacto
                    concluido={abaAlunoDoCurso(curso) === "encerrados"}
                    curso={curso}
                    key={curso.id}
                    matricula={{ status: "Aprovada", progresso: curso.progresso }}
                    onEntrarNoCurso={onNavigate ? () => abrirCurso(curso.id) : null}
                  />
                ))}
            </ul>
          ) : (
            <EmptyState message={ABAS_CURSOS_ALUNO.find((item) => item.id === abaCursosAluno).vazio} />
          )}
        </>
      )}

      {modaisExecucaoAvaliacao}
    </div>
  );
}

// Primeiro item NAO feito e liberado do curso inteiro, na ordem estrita da
// trilha (montarItensOrdenadosAluno, a mesma regra da tela do modulo) -
// alimenta o botao "▶ Continuar: {proximo item}" do cartao do curso. Um
// modulo bloqueado encerra a busca (nada depois dele esta liberado). Quiz so
// conta como "proximo" quando pode ser respondido agora - uma avaliacao
// agendada/encerrada nao vira destino do botao.
function obterProximoItemLiberado(modulosComEstado) {
  for (const { bloqueado, modulo } of modulosComEstado) {
    if (bloqueado) {
      break;
    }

    const proximoPasso = encontrarProximoPassoAluno(montarItensOrdenadosAluno(modulo));
    if (proximoPasso) {
      return proximoPasso.tipo === "material"
        ? { tipo: "material", item: proximoPasso.conteudo, modulo }
        : { tipo: "quiz", item: proximoPasso.quiz, modulo };
    }
  }

  return null;
}

/* Tela do curso (Aluno), docs/historico/TelaConteudosAlunos/PROMPT-agente-trilha-
   aluno-modulo-em-tela-propria.md: substitui o acordeao de modulos por uma
   grade de cartoes (2 colunas a partir de 1024px), igual a lista de
   modulos do Professor/Coordenador - clicar num cartao liberado abre
   TelaModuloGestaoAluno.jsx (`/app/conteudos/:cursoId/modulos/:moduloId`).
   Cartao do curso (CartaoCursoModulo, variante grande) com selo ("🏆
   Certificado emitido" > "Concluído" > "Curso em andamento",
   obterSeloCursoAluno) e o botao "▶ Continuar: {proximo item}"
   (obterProximoItemLiberado) quando sobra algo nao concluido. Aviso de
   avaliacao liberada, igual a hoje, logo abaixo do cartao. */
function TelaCursoAluno({
  avaliacaoLiberada,
  curso: cursoBase,
  modulosComEstado,
  onAbrirModulo,
  onContinuar,
  onIrParaAvaliacao,
  onVerCertificado,
  onVoltarConteudos,
  statusCertificado = null,
  temTentativaLiberada = false
}) {
  const assistente = useAssistenteChatbotOpcional();
  // Selo "Certificado emitido" ja com o status recarregado (chegou a
  // notificacao), mesmo antes de a lista de matriculas ser buscada de novo.
  const curso =
    statusCertificado?.certificadoEmitidoEm && !cursoBase.certificadoEmitidoEm
      ? { ...cursoBase, certificadoEmitidoEm: statusCertificado.certificadoEmitidoEm }
      : cursoBase;
  const percentualCurso = clampPercent(curso.progresso);
  const selo = obterSeloCursoAluno(curso);
  const proximoItem = useMemo(() => obterProximoItemLiberado(modulosComEstado), [modulosComEstado]);
  const indiceEmAndamento = modulosComEstado.findIndex((item) => !item.bloqueado && !item.concluido);
  // Nota: a trilha nao sabe se ha avaliacao formal (Prova/Exercicio) - so
  // mostra a nota quando a matricula ja tem uma lancada (> 0); senao "—",
  // para nao sugerir um "0,0" que nunca foi dado.
  const quizzesDoModulo = (modulo) => [...modulo.conteudos.flatMap((conteudo) => conteudo.quizzes || []), ...modulo.quizzes];
  const kpisCurso = montarKpisCursoAluno({
    itensConcluidos: modulosComEstado.reduce(
      (total, { modulo }) =>
        total + modulo.conteudos.filter((conteudo) => conteudo.concluido).length + quizzesDoModulo(modulo).filter(quizFoiEnviado).length,
      0
    ),
    modulosConcluidos: modulosComEstado.filter((item) => item.concluido).length,
    nota: Number(curso.notaFinal) > 0 ? curso.notaFinal : null,
    totalItens: modulosComEstado.reduce((total, { modulo }) => total + modulo.conteudos.length + quizzesDoModulo(modulo).length, 0),
    totalModulos: modulosComEstado.length
  });

  return (
    <div className="conteudos-aluno trilha-conteudos">
      {onVoltarConteudos ? <BotaoVoltar caminho={`Meus cursos › ${curso.titulo}`} destino="Cursos" onClick={onVoltarConteudos} /> : null}

      <CartaoCursoModulo
        curso={curso}
        kpis={kpisCurso}
        legendaProgresso={`${Math.round(percentualCurso)}% do curso concluído`}
        percentual={percentualCurso}
        rotulo={rotuloModeloDoCurso(curso) ? `Curso · ${rotuloModeloDoCurso(curso)}` : "Curso"}
        selo={selo}
        variante="medio"
      />

      {/* "Continuar" + situacao do certificado (item 3 da auditoria de
          28/11). Com o aviso verde de avaliacao liberada logo abaixo, a faixa
          nao repete "falta avaliacao" (o aviso ja tem o botao). */}
      <FaixaSituacaoCertificado
        ocultarAvaliacaoPendente={Boolean(avaliacaoLiberada)}
        onFalarComSuporte={
          assistente
            ? () => assistente.abrirChamadoNoAssistente(`Minha nota final no curso ${curso.titulo} ficou abaixo de 7,00 e não tenho mais tentativas. Quais são as opções?`)
            : null
        }
        onIrParaAvaliacoes={onIrParaAvaliacao}
        onVerCertificado={onVerCertificado}
        status={statusCertificado}
        temTentativaLiberada={temTentativaLiberada}
      >
        {proximoItem && onContinuar ? (
          <Botao className="linha-icone-texto" onClick={() => onContinuar(proximoItem)} tamanho="pequeno" variante="primario">
            <TbChevronRight aria-hidden="true" size="1rem" /> Continuar: {proximoItem.item.titulo}
          </Botao>
        ) : null}
      </FaixaSituacaoCertificado>

      {avaliacaoLiberada ? (
        <AvisoAvaliacaoLiberada avaliacao={avaliacaoLiberada} onIrParaAvaliacao={onIrParaAvaliacao} />
      ) : null}

      {modulosComEstado.length === 0 ? (
        <p className="texto-vazio" role="status">Nenhum conteúdo publicado neste curso ainda.</p>
      ) : (
        <>
          <h3 className="modulos-curso-aluno__titulo-secao">Módulos do curso</h3>
          <ul aria-label="Módulos do curso" className="modulos-curso-aluno" role="list">
            {modulosComEstado.map(({ bloqueado, concluido, indice, modulo }) => {
              const percentualModulo = Math.round(clampPercent(modulo.progresso));
              const emAndamento = indice === indiceEmAndamento;
              const quizzesVinculados = modulo.conteudos.flatMap((conteudo) => conteudo.quizzes || []);
              const totalItensModulo = modulo.conteudos.length + quizzesVinculados.length + modulo.quizzes.length;
              const totalConcluidosModulo =
                modulo.conteudos.filter((conteudo) => conteudo.concluido).length +
                quizzesVinculados.filter((quiz) => Number(quiz.tentativasRealizadas || 0) > 0).length +
                modulo.quizzes.filter((quiz) => Number(quiz.tentativasRealizadas || 0) > 0).length;
              const textoBloqueio = `Conclua o módulo ${String(indice).padStart(2, "0")} para liberar`;

              return (
                <li key={modulo.id}>
                  <button
                    aria-disabled={bloqueado}
                    className={`modulos-curso-aluno__item${emAndamento ? " modulos-curso-aluno__item--andamento" : ""}${bloqueado ? " modulos-curso-aluno__item--bloqueado" : ""}`}
                    onClick={() => !bloqueado && onAbrirModulo?.(modulo.id)}
                    title={bloqueado ? textoBloqueio : undefined}
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className={`modulos-curso-aluno__numero${emAndamento ? " modulos-curso-aluno__numero--andamento" : ""}${bloqueado ? " modulos-curso-aluno__numero--bloqueado" : ""}`}
                    >
                      {bloqueado ? <TbLock size={16} /> : String(indice + 1).padStart(2, "0")}
                    </span>
                    <span className="modulos-curso-aluno__corpo">
                      <strong className="modulos-curso-aluno__titulo">{modulo.titulo}</strong>
                      {bloqueado ? (
                        <span className="modulos-curso-aluno__bloqueio-texto">{textoBloqueio}</span>
                      ) : (
                        <span className="modulos-curso-aluno__direita">
                          <span className="modulos-curso-aluno__contagem">
                            {totalConcluidosModulo} de {totalItensModulo} concluído{totalItensModulo === 1 ? "" : "s"}
                          </span>
                          <span className="modulos-curso-aluno__barra">
                            <BarraProgresso mostrarTexto={false} percentual={percentualModulo} />
                          </span>
                          <span className="modulos-curso-aluno__percentual">{percentualModulo}%</span>
                          {concluido ? <TbCheck aria-hidden="true" className="modulos-curso-aluno__check" size={18} /> : null}
                        </span>
                      )}
                    </span>
                    {bloqueado ? null : (
                      <span aria-hidden="true" className="modulos-curso-aluno__seta">
                        <TbChevronRight size={18} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

// Avaliacao aqui e sempre a prova/exercicio formal (tipoAvaliacao !== 1) -
// quiz nunca aparece neste aviso, ver AvisoAvaliacaoLiberada no caller.
function AvisoAvaliacaoLiberada({ avaliacao, onIrParaAvaliacao }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0, scale: 1 }}
      aria-label="Avaliação liberada"
      className="cartao-avaliacao-liberada"
      initial={{ opacity: 0, y: -6, scale: 0.98 }}
      role="status"
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <span aria-hidden="true" className="cartao-avaliacao-liberada__icone">
        <TbCircleCheck size={26} />
      </span>
      <div className="cartao-avaliacao-liberada__info">
        <strong>🎉 Etapa concluída!</strong>
        <p>
          Você concluiu todas as etapas de conteúdo deste curso! A avaliação &ldquo;{avaliacao.titulo}&rdquo; já está
          disponível para você realizar.
        </p>
      </div>
      {onIrParaAvaliacao ? (
        <Botao className="linha-icone-texto" onClick={onIrParaAvaliacao} tamanho="pequeno" variante="sucesso">
          <TbTrophy aria-hidden="true" size="1rem" />
          Ir para a avaliação
        </Botao>
      ) : null}
    </motion.div>
  );
}

function normalizeEvaluationType(type) {
  const labels = {
    1: "Quiz",
    2: "Prova",
    3: "Exercício"
  };

  if (typeof type === "number") {
    return labels[type] || "Avaliação";
  }

  return type || "Avaliação";
}

function calcularProgressoModulo(conteudos) {
  if (!conteudos.length) {
    return 0;
  }

  const concluidos = conteudos.filter((conteudo) => conteudo.concluido).length;
  return (concluidos / conteudos.length) * 100;
}

function normalizeQuestionType(type) {
  const labels = {
    1: "Multipla escolha",
    2: "Verdadeiro/Falso",
    3: "Dissertativa",
    4: "Afirmativas combinadas"
  };

  if (typeof type === "number") {
    return labels[type] || "Questão";
  }

  return type || "Questão";
}

function criarRespostasIniciais(questoes) {
  return Object.fromEntries(
    questoes.map((questao) => [
      questao.id,
      {
        questaoId: questao.id,
        alternativaId: null,
        respostaTexto: ""
      }
    ])
  );
}

/* Rascunho de tentativa em andamento — persistido no localStorage pra
   sobreviver a fechar aba/recarregar/navegar pra outra tela. Nao existe
   conceito de "tentativa em andamento" no backend (a TentativaAvaliacao so
   e criada no envio final, atomicamente — ver AvaliacaoService.EnviarRespostasAlunoAsync),
   entao reabrir a mesma avaliacao nunca cria uma tentativa nova por si so;
   o rascunho so evita que o aluno perca as respostas que ja tinha dado.
   Escopado por usuario (mesmo navegador pode ter sessoes demo diferentes)
   e invalidado se o numero de tentativas ja usadas no servidor mudou desde
   que o rascunho foi salvo (ex.: enviada por outra aba/dispositivo). */
const CHAVE_RASCUNHO_AVALIACAO = "edtech.rascunhoAvaliacao";

function obterIdUsuarioLogado() {
  try {
    // "usuarioLogado" mora em sessionStorage desde a auditoria de segurança
    // 09/11 (ver webStorage.js) - so a leitura do usuario muda aqui; o
    // rascunho em si continua em localStorage de proposito, pra sobreviver
    // a fechar a aba (ver comentario de CHAVE_RASCUNHO_AVALIACAO acima).
    const bruto = window.sessionStorage.getItem("usuarioLogado");
    const usuario = bruto ? JSON.parse(bruto) : null;
    return usuario?.id ?? null;
  } catch {
    return null;
  }
}

function montarChaveRascunho(avaliacaoId) {
  const usuarioId = obterIdUsuarioLogado();
  return usuarioId ? `${CHAVE_RASCUNHO_AVALIACAO}.${usuarioId}.${avaliacaoId}` : null;
}

function lerRascunhoAvaliacao(avaliacaoId) {
  const chave = montarChaveRascunho(avaliacaoId);
  if (!chave) {
    return null;
  }

  try {
    const bruto = window.localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

function salvarRascunhoAvaliacao(avaliacaoId, dados) {
  const chave = montarChaveRascunho(avaliacaoId);
  if (!chave) {
    return;
  }

  try {
    window.localStorage.setItem(chave, JSON.stringify(dados));
  } catch {
    // localStorage indisponivel (modo privado, quota) - progresso fica so em memoria.
  }
}

function removerRascunhoAvaliacao(avaliacaoId) {
  const chave = montarChaveRascunho(avaliacaoId);
  if (!chave) {
    return;
  }

  try {
    window.localStorage.removeItem(chave);
  } catch {
    // ignora
  }
}

function rascunhoAvaliacaoValido(avaliacao) {
  const rascunho = lerRascunhoAvaliacao(avaliacao.id);
  if (!rascunho) {
    return null;
  }

  const tentativasAtuais = avaliacao.tentativasRealizadas || 0;
  return rascunho.tentativasRealizadasNoMomento === tentativasAtuais ? rascunho : null;
}

function formatScore(value) {
  return Number(value || 0).toFixed(1).replace(".", ",");
}

function formatarTempoRestante(segundosRestantes) {
  const segundosPositivos = Math.max(0, segundosRestantes);
  const minutos = Math.floor(segundosPositivos / 60);
  const segundos = segundosPositivos % 60;
  return `${String(minutos).padStart(2, "0")}:${String(segundos).padStart(2, "0")}`;
}

// Selo do cartao do curso do aluno (docs/historico/TelaConteudosAlunos/PROMPT-agente-
// trilha-aluno-modulo-em-tela-propria.md, item 3): "Certificado emitido" so
// quando o certificado foi EMITIDO DE FATO (matricula.certificadoEmitidoEm,
// preenchido por EmissaoCertificadoService) - nao so por progresso() >= 100,
// que pode terminar antes da emissao (nota final, criterios do curso etc.).
// Revogado pelo Admin (pacote 4) nao conta como emitido (teste dos perfis 27/11).
export function obterSeloCursoAluno(curso) {
  if (curso.certificadoEmitidoEm && !curso.certificadoRevogadoEm) {
    return "🏆 Certificado emitido";
  }

  return clampPercent(curso.progresso) >= 100 ? "Concluído" : "Curso em andamento";
}

export function obterDisponibilidadeAvaliacao(avaliacao) {
  const agora = new Date();
  const abertura = parseApiDate(avaliacao.dataAbertura);
  const fechamento = parseApiDate(avaliacao.dataFechamento);

  if (!avaliacao.totalQuestoes) {
    return {
      podeRealizar: false,
      label: "Sem questões",
      mensagem: "Esta avaliação ainda não possui questões publicadas.",
      tone: "warning"
    };
  }

  if (avaliacao.progressoLiberado === false) {
    return {
      podeRealizar: false,
      label: "Bloqueada",
      mensagem: avaliacao.conteudoDidaticoId
        ? "Conclua o conteúdo deste quiz para liberá-lo."
        : avaliacao.moduloId
          ? "Conclua todos os conteúdos deste módulo para liberar esta avaliação."
          : "Conclua todos os conteúdos e quizzes do curso para liberar a avaliação final.",
      tone: "warning"
    };
  }

  // Tentativa extra paga (30/11): Prova/Exercicio sem tentativa e com a melhor
  // nota abaixo de 7,0 deixa de aparecer como "Concluida" em verde.
  if (avaliacao.reprovada) {
    return {
      podeRealizar: false,
      label: "Reprovada",
      mensagem: "Você ficou abaixo de 7,0 e usou todas as tentativas desta avaliação.",
      tone: "danger"
    };
  }

  if (Number(avaliacao.tentativasRestantes || 0) <= 0) {
    return {
      podeRealizar: false,
      label: "Concluída",
      mensagem: "Você já usou todas as tentativas desta avaliação.",
      tone: "success"
    };
  }

  if (abertura && abertura > agora) {
    return {
      podeRealizar: false,
      label: "Agendada",
      mensagem: `Esta avaliação abre em ${formatDate(avaliacao.dataAbertura)}.`,
      tone: "warning"
    };
  }

  if (fechamento && fechamento < agora) {
    return {
      podeRealizar: false,
      label: "Encerrada",
      mensagem: "O período para responder esta avaliação já foi encerrado.",
      tone: "danger"
    };
  }

  return {
    podeRealizar: true,
    label: "Disponível",
    mensagem: "Avaliação disponível para resposta.",
    tone: "success"
  };
}

function agruparModulosPorCurso(modulos) {
  const grupos = new Map();

  modulos.forEach((modulo) => {
    const cursoId = Number(modulo.cursoId);
    if (!cursoId) {
      return;
    }

    if (!grupos.has(cursoId)) {
      grupos.set(cursoId, []);
    }

    grupos.get(cursoId).push(modulo);
  });

  grupos.forEach((itens) => {
    itens.sort((moduloA, moduloB) => {
      const dataA = timestampFromApiDate(moduloA.dataCriacao);
      const dataB = timestampFromApiDate(moduloB.dataCriacao);

      if (dataA !== dataB) {
        return dataA - dataB;
      }

      return (moduloA.titulo || "").localeCompare(moduloB.titulo || "", "pt-BR");
    });
  });

  return grupos;
}

function obterTituloCursoMatricula(matricula, cursoPorId) {
  const cursoId = Number(matricula.cursoId);
  const curso = cursoPorId.get(cursoId);
  const cursoDaMatricula = typeof matricula.curso === "string" ? matricula.curso : matricula.curso?.titulo;

  return curso?.titulo || cursoDaMatricula || matricula.cursoTitulo || (cursoId ? `Curso #${cursoId}` : "Curso sem título");
}

function obterNomeTurmaMatricula(matricula, turmaPorId) {
  const turmaId = Number(matricula.turmaId || matricula.turma?.id);
  const turma = turmaPorId.get(turmaId);
  const turmaDaMatricula = typeof matricula.turma === "string" ? matricula.turma : matricula.turma?.nomeTurma;

  return turma?.nomeTurma || turmaDaMatricula || matricula.nomeTurma || (turmaId ? `Turma #${turmaId}` : null);
}

function obterIndiceAcentoAcademico(valor) {
  const texto = String(valor || "default");
  let hash = 0;

  for (let index = 0; index < texto.length; index += 1) {
    hash = (hash * 31 + texto.charCodeAt(index)) % ACADEMIC_ACCENTS.length;
  }

  return Math.abs(hash);
}

function obterAcentoAcademico(valor, offset = 0) {
  const indiceBase = obterIndiceAcentoAcademico(valor);
  const indice = (indiceBase + offset + ACADEMIC_ACCENTS.length) % ACADEMIC_ACCENTS.length;

  return obterAcentoAcademicoPorIndice(indice);
}

function obterAcentoAcademicoPorIndice(indice) {
  const indiceNormalizado = ((indice % ACADEMIC_ACCENTS.length) + ACADEMIC_ACCENTS.length) % ACADEMIC_ACCENTS.length;

  return {
    ...ACADEMIC_ACCENTS[indiceNormalizado],
    indice: indiceNormalizado
  };
}

function estaConcluido(progresso) {
  return Boolean(
    progresso &&
      (Number(progresso.percentualConclusao || 0) >= 100 ||
        normalizeProgressStatus(progresso.statusProgresso) === "Concluido")
  );
}

