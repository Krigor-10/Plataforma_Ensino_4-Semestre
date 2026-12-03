import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MdLogout } from "react-icons/md";
import { TbRefresh } from "react-icons/tb";
import Botao from "../components/Botao.jsx";
import CampoBuscaCursos from "../components/CampoBuscaCursos.jsx";
import ErrorBoundary from "../components/ErrorBoundary.jsx";
import { InlineMessage, PanelCard } from "../components/Primitives.jsx";
import { useFocusTrap } from "../hooks/useFocusTrap.js";
import { useBloqueioScroll } from "../hooks/useBloqueioScroll.js";
import { useRecargaAutomatica } from "../hooks/useRecargaAutomatica.js";
import LayoutWorkspace from "./workspace/LayoutWorkspace.jsx";
import { SecaoAlunos } from "./workspace/SecaoAlunos.jsx";
import { SecaoAvaliacoesProfessor } from "./workspace/SecaoAvaliacoesProfessor.jsx";
import { SecaoConteudosProfessor } from "./workspace/SecaoConteudosProfessor.jsx";
import { SecaoChamados } from "./workspace/SecaoChamados.jsx";
import { SecaoCoordenadores } from "./workspace/SecaoCoordenadores.jsx";
import { SecaoCursos } from "./workspace/SecaoCursos.jsx";
import { SecaoAvaliacoesAluno, SecaoConteudosAluno, SecaoCursosAluno } from "./workspace/SecoesAluno.jsx";
import { SecaoMatriculas, SecaoMeusCursosMatriculados } from "./workspace/SecaoMatriculas.jsx";
import { SecaoProfessores } from "./workspace/SecaoProfessores.jsx";
import { SecaoTurmasProfessor } from "./workspace/SecaoTurmasProfessor.jsx";
import { ModalPerfilWorkspace } from "./workspace/ModalPerfilWorkspace.jsx";
import { DashboardAdmin } from "./workspace/DashboardAdmin.jsx";
import { DashboardAluno } from "./workspace/DashboardAluno.jsx";
import { DashboardCoordenador } from "./workspace/DashboardCoordenador.jsx";
import { DashboardProfessor } from "./workspace/DashboardProfessor.jsx";
import { SecaoCertificados } from "./workspace/SecaoCertificados.jsx";
import { APP_SECTIONS, getSectionMeta, MANAGER_ROLES, EMPTY_SNAPSHOT } from "../data/appConfig.js";
import { listarChamadosParaStaff } from "../lib/chamadosApi.js";
import { hasSnapshotData, loadWorkspaceSnapshot, mapById } from "../lib/dashboard.js";
import { ApiError } from "../lib/api.js";
import { formatDate, formatGrade, maskCpf, normalizeStatus, timestampFromApiDate } from "../lib/format.js";
import { normalizePath } from "../lib/router.js";
import { calcularXp } from "../lib/xp.js";

export default function WorkspaceScreen({
  canDisableDemoMode,
  isDemoMode,
  onDemoModeExit,
  route,
  usuario,
  onNavigate,
  onLogout,
  onSessionExpired,
  onUsuarioAtualizado
}) {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  // Recarga automatica (pendencia 16 de 30/11): quando true, a proxima
  // carga do painel e silenciosa - sem "carregando", e se falhar mantem os
  // dados atuais em vez de mostrar erro.
  const recargaSilenciosaRef = useRef(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [abaPerfilInicial, setAbaPerfilInicial] = useState("informacoes");
  const [confirmacaoSessao, setConfirmacaoSessao] = useState(null);

  // Abre "Meu perfil" numa aba especifica - usado pelo avatar do topo (aba
  // padrao "informacoes") e pelo atalho "Configurar assistente" de Chamados
  // (docs/chatbot/PROMPT-agente-assistente-config-no-perfil.md, direto na
  // aba "configuracoes").
  function abrirPerfil(aba = "informacoes") {
    setAbaPerfilInicial(aba);
    setIsProfileOpen(true);
  }

  const role = usuario.tipoUsuario || "";
  const isManager = MANAGER_ROLES.has(role);
  const isProfessor = role === "Professor";
  const isStudent = role === "Aluno";

  // Lista (e não só o total): o Panorama do Admin/Coordenador resume os
  // assuntos e a idade do chamado mais antigo (docs/historico/dashboards, 01/12).
  const [chamadosAbertos, setChamadosAbertos] = useState([]);
  const contadorChamadosAbertos = chamadosAbertos.length;

  // Independente da secao atual - o contador no menu lateral precisa
  // atualizar mesmo quando o Admin/Coordenador esta em outra tela.
  useEffect(() => {
    if (!isManager) return undefined;

    let ignore = false;
    listarChamadosParaStaff(1)
      .then((lista) => {
        if (!ignore) setChamadosAbertos(Array.isArray(lista) ? lista : []);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [isManager, refreshKey]);

  const sections = useMemo(
    () =>
      APP_SECTIONS.filter((section) => section.roles.includes(role)).map((section) => {
        if (section.key === "matriculas" && role === "Aluno") {
          return { ...section, label: "Catálogo de cursos" };
        }

        // PROMPT-agente-tela-inscricoes.md: so o que o Admin ve muda de nome
        // ("Matriculas" -> "Inscricoes") - a chave de rota "matriculas"
        // continua a mesma, matricula no banco/codigo nao muda.
        if (section.key === "matriculas" && role === "Admin") {
          return { ...section, label: "Inscrições" };
        }

        if (section.key === "turmas" && role === "Professor") {
          return { ...section, label: "Progresso" };
        }

        return section;
      }),
    [role]
  );
  const navSections = useMemo(
    () => sections.filter((section) => section.showInSidebar !== false && !(isStudent && section.key === "matriculas")),
    [isStudent, sections]
  );

  const activeSection = sections.some((section) => section.key === route.section)
    ? route.section
    : "dashboard";
  const isDashboard = activeSection === "dashboard";
  const showOverviewCards =
    !isDashboard &&
    (isManager
      ? false
      : !isProfessor && activeSection !== "conteudos" && !(isStudent && ["avaliacoes", "matriculas", "meus-cursos", "cursos-matriculados", "certificados"].includes(activeSection)));
  // Secoes que sempre renderizam seu proprio cabecalho.cabecalho-pagina (titulo +
  // subtitulo) — mostrar o hero generico ali so duplicaria o titulo da pagina.
  const SECOES_COM_CABECALHO_PROPRIO = [
    "cursos",
    "turmas",
    "alunos",
    "professores",
    "coordenadores",
    "matriculas",
    "cursos-matriculados",
    "chamados"
  ];
  // Busca da grade de cursos do professor em Cursos e Avaliacoes (pendencia
  // 6 de 30/11): o titulo dessas duas telas e este cabecalho generico, entao o
  // campo fica aqui, a direita do titulo, e o texto desce pra grade. Progresso
  // tem cabecalho proprio (SecaoTurmasProfessor) e guarda a busca la.
  const [buscaCursosProfessor, setBuscaCursosProfessor] = useState("");
  const mostrarBuscaCursosProfessor =
    isProfessor && (activeSection === "conteudos" || activeSection === "avaliacoes") && !route.param;

  useEffect(() => {
    setBuscaCursosProfessor("");
  }, [activeSection]);

  const ocultarHeroGenerico =
    (isStudent && (activeSection === "conteudos" || activeSection === "avaliacoes" || activeSection === "meus-cursos") && Boolean(route.param)) ||
    (isProfessor && (activeSection === "conteudos" || activeSection === "avaliacoes") && Boolean(route.param)) ||
    SECOES_COM_CABECALHO_PROPRIO.includes(activeSection);

  useEffect(() => {
    // Modulos e Professores por Curso sairam do menu do Coordenador e do
    // Admin (viraram parte da tela unica do curso) - quem ainda tiver essas
    // URLs salvas/em favoritos volta pra Cursos, em vez de cair no fallback
    // generico pro Dashboard. Professor continua usando "turmas" (Progresso),
    // entao o redirect so vale pra quem perdeu a secao de fato.
    if ((role === "Coordenador" || role === "Admin") && (route.section === "modulos" || route.section === "turmas")) {
      onNavigate("/app/cursos", { replace: true });
      return;
    }

    // Tela do modulo e tela da avaliacao (Admin/Coordenador, docs/historico/fluxo-
    // coordenador/PROMPT-agente-modulo-tela-propria.md e ...-avaliacao-tela-
    // propria.md): /app/cursos/:id/modulos/:moduloId e /app/cursos/:id/
    // avaliacoes/:avaliacaoId. Professor ganhou a mesma tela do modulo em
    // /app/conteudos/:id/modulos/:moduloId (docs/historico/TelaConteudosProfessor/
    // PROMPT-agente-fluxo-professor-igual-coordenador.md, etapa 2) - sem essa
    // segunda condicao, este efeito cortava o /modulos/:moduloId de volta pro
    // canonico so com section/param assim que o professor clicava num modulo
    // (tela "piscava" e voltava pra lista). Qualquer outra combinacao
    // continua cortada, como antes.
    const temModuloNaRota =
      (activeSection === "cursos" || activeSection === "conteudos") &&
      Boolean(route.param) &&
      route.subsecao === "modulos" &&
      Boolean(route.subparam);
    const temAvaliacaoNaRota =
      activeSection === "cursos" && Boolean(route.param) && route.subsecao === "avaliacoes" && Boolean(route.subparam);
    const subsecaoNaRota = temModuloNaRota
      ? `/modulos/${route.subparam}`
      : temAvaliacaoNaRota
        ? `/avaliacoes/${route.subparam}`
        : "";

    const canonicalPath =
      activeSection === "dashboard"
        ? "/app"
        : `/app/${activeSection}${route.param ? `/${route.param}` : ""}${subsecaoNaRota}`;
    const currentPath = window.location.pathname || "/app";

    if (normalizePath(currentPath) !== canonicalPath) {
      onNavigate(canonicalPath, { replace: true });
    }
  }, [activeSection, onNavigate, role, route.param, route.section, route.subparam, route.subsecao]);

  useBloqueioScroll(Boolean(confirmacaoSessao));

  useEffect(() => {
    if (!confirmacaoSessao) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setConfirmacaoSessao(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmacaoSessao]);

  useEffect(() => {
    let ignore = false;

    async function loadWorkspace() {
      const silenciosa = recargaSilenciosaRef.current;
      recargaSilenciosaRef.current = false;

      try {
        if (!silenciosa) {
          setStatus("loading");
          setError("");
        }

        const nextSnapshot = await loadWorkspaceSnapshot(usuario);

        if (ignore) {
          return;
        }

        // Sem mudanca, mantem o mesmo objeto: as telas nao re-renderizam a
        // cada minuto a toa.
        setSnapshot((atual) => (JSON.stringify(atual) === JSON.stringify(nextSnapshot) ? atual : nextSnapshot));
        setStatus("ready");
        setError("");
      } catch (err) {
        if (ignore) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired();
          return;
        }

        if (silenciosa) {
          return;
        }

        setStatus("error");
        setError(err.message || "Não foi possível carregar o painel agora.");
      }
    }

    loadWorkspace();

    return () => {
      ignore = true;
    };
  }, [onSessionExpired, refreshKey, role, usuario]);

  const recarregarSilenciosamente = useCallback(() => {
    recargaSilenciosaRef.current = true;
    setRefreshKey((current) => current + 1);
  }, []);

  useRecargaAutomatica({ ativo: status === "ready" && !isDemoMode, onRecarregar: recarregarSilenciosamente });

  const cursoById = useMemo(() => mapById(snapshot.cursos), [snapshot.cursos]);
  const alunoById = useMemo(() => mapById(snapshot.alunos), [snapshot.alunos]);
  const professorById = useMemo(() => mapById(snapshot.professores), [snapshot.professores]);
  const turmaById = useMemo(() => mapById(snapshot.turmas), [snapshot.turmas]);

  const professorTurmas = useMemo(
    () => snapshot.turmas.filter((turma) => turma.professorId === usuario.id),
    [snapshot.turmas, usuario.id]
  );

  const professorCursos = useMemo(() => {
    const ids = new Set(professorTurmas.map((turma) => turma.cursoId));
    return snapshot.cursos.filter((curso) => ids.has(curso.id));
  }, [professorTurmas, snapshot.cursos]);

  const coordenadorCursos = useMemo(() => {
    if (role !== "Coordenador") {
      return snapshot.cursos;
    }

    return snapshot.cursos.filter((curso) => curso.coordenadorId === usuario.id && cursoEstaAtivo(curso));
  }, [role, snapshot.cursos, usuario.id]);

  const visibleCursos = isProfessor ? professorCursos : snapshot.cursos;
  const cursosDaSecaoCursos = role === "Coordenador" ? coordenadorCursos : visibleCursos;

  const coordenadorTurmas = useMemo(() => {
    if (role !== "Coordenador") {
      return snapshot.turmas;
    }

    const idsCursosCoordenador = new Set(coordenadorCursos.map((curso) => curso.id));
    return snapshot.turmas.filter((turma) => idsCursosCoordenador.has(turma.cursoId));
  }, [coordenadorCursos, role, snapshot.turmas]);

  const cursoByIdParaTurmas = useMemo(
    () => (role === "Coordenador" ? mapById(coordenadorCursos) : cursoById),
    [coordenadorCursos, cursoById, role]
  );

  const modulosDaSecaoModulos = useMemo(() => {
    if (role !== "Coordenador" && !isProfessor) {
      return snapshot.modulos;
    }

    const idsCursosAcademicos = new Set(cursosDaSecaoCursos.map((curso) => curso.id));
    return snapshot.modulos.filter((modulo) => idsCursosAcademicos.has(modulo.cursoId));
  }, [cursosDaSecaoCursos, isProfessor, role, snapshot.modulos]);

  // Agrupado por matricula (nao "um pagamento por matricula"): desde que uma
  // compra cancelada pode ser refeita (prompt-agente-inscricoes-v3.md, item
  // 3), a MESMA matricula pode acumular varios Pagamentos ao longo do tempo
  // (Cancelado -> Pendente novo -> Pago, por exemplo) - precisa do pendente
  // e do pago especificos, nao so "o ultimo da lista".
  const pagamentosPorMatriculaId = useMemo(() => {
    const mapa = new Map();
    snapshot.pagamentos.forEach((pagamento) => {
      const lista = mapa.get(pagamento.matriculaId) || [];
      lista.push(pagamento);
      mapa.set(pagamento.matriculaId, lista);
    });
    return mapa;
  }, [snapshot.pagamentos]);

  // Curso pago sem NENHUM pagamento Pago nao conta como "ativo"/"liberado" em
  // nenhuma tela do aluno (Dashboard, Progresso, Conteudos) — so a matricula
  // aprovada nao basta. Cobre tanto o pendente de sempre quanto o caso novo
  // de "so tem Cancelado" (desistiu ou venceu e ainda nao comprou de novo) -
  // StatusPagamento.Pago = 2.
  const matriculaIdsComPagamentoPendente = useMemo(() => {
    const semAcessoLiberado = new Set();
    pagamentosPorMatriculaId.forEach((pagamentosDaMatricula, matriculaId) => {
      const temPago = pagamentosDaMatricula.some((pagamento) => Number(pagamento.status) === 2);
      if (!temPago) {
        semAcessoLiberado.add(matriculaId);
      }
    });
    return semAcessoLiberado;
  }, [pagamentosPorMatriculaId]);
  const progressoCursoPorMatriculaId = useMemo(
    () => mapById((snapshot.progressos.cursos || []).map((progresso) => ({ ...progresso, id: progresso.matriculaId }))),
    [snapshot.progressos.cursos]
  );

  const matriculaRows = useMemo(
    () =>
      snapshot.matriculas.map((matricula) => {
        const pagamentosDaMatricula = pagamentosPorMatriculaId.get(matricula.id) || [];
        const pagamentoPago = pagamentosDaMatricula.find((pagamento) => Number(pagamento.status) === 2);
        const pagamentoPendente = pagamentosDaMatricula.find((pagamento) => Number(pagamento.status) === 1);
        const pagamentoAtual = pagamentoPendente || pagamentoPago;
        const progresso = progressoCursoPorMatriculaId.get(matricula.id);

        return {
          id: matricula.id,
          codigoRegistro: matricula.codigoRegistro,
          alunoId: matricula.alunoId,
          cursoId: matricula.cursoId,
          turmaId: matricula.turmaId,
          aluno: matricula.aluno?.nome || alunoById.get(matricula.alunoId)?.nome || `Aluno #${matricula.alunoId}`,
          curso: matricula.curso?.titulo || cursoById.get(matricula.cursoId)?.titulo || `Curso #${matricula.cursoId}`,
          turma:
            matricula.turma?.nomeTurma ||
            turmaById.get(matricula.turmaId)?.nomeTurma ||
            null,
          professor:
            turmaById.get(matricula.turmaId)?.professorNome ||
            professorById.get(turmaById.get(matricula.turmaId)?.professorId)?.nome ||
            null,
          notaFinal: matricula.notaFinal ?? 0,
          status: normalizeStatus(matricula.status),
          dataSolicitacao: matricula.dataSolicitacao,
          // Gratuito (nenhum pagamento nunca existiu) ou pago com Pagamento
          // Pago confirmado - "so Cancelado" (desistiu/venceu) NAO libera,
          // mesmo com a matricula Aprovada (prompt-agente-inscricoes-v3.md).
          acessoLiberado: pagamentosDaMatricula.length === 0 || Boolean(pagamentoPago),
          pagamentoStatus: pagamentoAtual?.status ?? null,
          pagamentoValor: pagamentoAtual?.valor ?? null,
          pagamentoVenceEm: pagamentoPendente?.venceEm ?? null,
          progresso: progresso?.percentualConclusao ?? 0
        };
      }),
    [alunoById, cursoById, pagamentosPorMatriculaId, professorById, progressoCursoPorMatriculaId, snapshot.matriculas, turmaById]
  );

  const studentApprovedCourseCount = useMemo(
    () =>
      new Set(
        snapshot.matriculas
          .filter((matricula) => normalizeStatus(matricula.status) === "Aprovada")
          .map((matricula) => matricula.cursoId)
      ).size,
    [snapshot.matriculas]
  );

  const approvedStudentRows = useMemo(
    () => matriculaRows.filter((item) => item.status === "Aprovada"),
    [matriculaRows]
  );

  const pendingStudentRows = useMemo(
    () => matriculaRows.filter((item) => item.status === "Pendente"),
    [matriculaRows]
  );

  const latestStudentRequest = useMemo(() => {
    const latest = [...snapshot.matriculas].sort(
      (left, right) => timestampFromApiDate(right.dataSolicitacao) - timestampFromApiDate(left.dataSolicitacao)
    )[0];

    return latest?.dataSolicitacao || null;
  }, [snapshot.matriculas]);

  const latestVisibleContent = useMemo(() => {
    const latest = [...snapshot.conteudos]
      .map((conteudo) => conteudo.publicadoEm || conteudo.atualizadoEm || conteudo.criadoEm || null)
      .filter(Boolean)
      .sort((left, right) => timestampFromApiDate(right) - timestampFromApiDate(left))[0];

    return latest || null;
  }, [snapshot.conteudos]);

  const overviewCards = useMemo(() => {
    if (isManager) {
      return [
        { label: "Cursos no ar", value: snapshot.cursos.length, detail: "catálogo principal" },
        { label: "Módulos", value: snapshot.modulos.length, detail: "estrutura acadêmica" },
        { label: "Alunos", value: snapshot.alunos.length, detail: "cadastros ativos" },
        { label: "Inscrições", value: snapshot.matriculas.length, detail: "solicitações registradas" }
      ];
    }

    if (isProfessor) {
      return [];
    }

    const approvedCount = matriculaRows.filter((item) => item.status === "Aprovada").length;
    const pendingCount = matriculaRows.filter((item) => item.status === "Pendente").length;
    const contentModuleCount = new Set(snapshot.conteudos.map((item) => item.moduloId)).size;

    return [
      { label: "Meus cursos", value: studentApprovedCourseCount, detail: "jornada ativa no momento" },
      { label: "Minhas inscrições", value: snapshot.matriculas.length, detail: "solicitações enviadas" },
      { label: "Avaliações", value: snapshot.avaliacoes.length, detail: "publicadas para suas turmas" },
      {
        label: "Conteúdos liberados",
        value: snapshot.conteudos.length,
        detail: contentModuleCount ? `${contentModuleCount} módulos com conteúdo` : "aguardando novas publicações"
      },
      { label: "Aprovadas", value: approvedCount, detail: "prontas para acompanhamento" },
      { label: "Pendentes", value: pendingCount, detail: "aguardando validação" }
    ];
  }, [
    isManager,
    isProfessor,
    matriculaRows,
    professorCursos.length,
    professorTurmas.length,
    snapshot.alunos.length,
    snapshot.avaliacoes.length,
    snapshot.conteudos,
    snapshot.modulos.length,
    snapshot.matriculas.length,
    studentApprovedCourseCount
  ]);

  const sectionMeta = getSectionMeta(activeSection, role);
  const hasData = hasSnapshotData(snapshot);

  // So Aluno ve XP, e so depois que o snapshot carregou de verdade - sem
  // hasData, a carga inicial mostraria "Nivel 1" (xp vazio) por um instante.
  const xpAluno = useMemo(
    () => (isStudent && hasData ? calcularXp(snapshot.progressos) : null),
    [isStudent, hasData, snapshot.progressos]
  );

  // Evita flash do card de carregamento inicial quando a API responde rapido
  // (<150ms). So aparece se a espera for perceptivel de verdade.
  const [exibirCargaInicial, setExibirCargaInicial] = useState(false);

  useEffect(() => {
    if (status !== "loading" || hasData) {
      setExibirCargaInicial(false);
      return undefined;
    }

    const temporizador = window.setTimeout(() => setExibirCargaInicial(true), 150);
    return () => window.clearTimeout(temporizador);
  }, [status, hasData]);
  const userInitials = useMemo(() => {
    const parts = String(usuario.nome || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (parts.length === 0) {
      return "US";
    }

    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  }, [usuario.nome]);

  const profileFacts = useMemo(() => {
    const baseFacts = [
      { label: "Nome completo", value: usuario.nome || "-" },
      { label: "E-mail", value: usuario.email || "-" },
      { label: "CPF", value: maskCpf(usuario.cpf || "") },
      { label: "Perfil", value: role || "-" }
    ];

    if (isStudent) {
      return [
        ...baseFacts,
        { label: "Última solicitação", value: formatDate(latestStudentRequest) },
        { label: "Última liberação", value: formatDate(latestVisibleContent) }
      ];
    }

    if (isProfessor) {
      return [
        ...baseFacts,
        { label: "Turmas vinculadas", value: `${professorTurmas.length}` },
        { label: "Cursos em foco", value: `${professorCursos.length}` }
      ];
    }

    return [
      ...baseFacts,
      { label: "Cursos no catálogo", value: `${snapshot.cursos.length}` }
    ];
  }, [
    isProfessor,
    isStudent,
    latestStudentRequest,
    latestVisibleContent,
    professorCursos.length,
    professorTurmas.length,
    role,
    snapshot.cursos.length,
    usuario.cpf,
    usuario.email,
    usuario.nome
  ]);

  const profileHighlights = useMemo(() => {
    if (isStudent) {
      return [
        `${studentApprovedCourseCount} curso(s) ativo(s)`,
        `${approvedStudentRows.length} inscrição(ões) aprovada(s)`,
        `${pendingStudentRows.length} solicitação(ões) pendente(s)`,
        `${snapshot.conteudos.length} conteúdo(s) liberado(s)`
      ];
    }

    if (isProfessor) {
      return [
        `${professorTurmas.length} turma(s) vinculada(s)`,
        `${professorCursos.length} curso(s) acompanhados`,
        `${snapshot.conteudos.length} conteúdo(s) no workspace`,
        `${snapshot.avaliacoes.length} avaliação(ões) planejada(s)`
      ];
    }

    return [
      `${snapshot.cursos.length} curso(s) no catálogo`,
      `${snapshot.alunos.length} aluno(s) ativos`
    ];
  }, [
    approvedStudentRows.length,
    isProfessor,
    isStudent,
    pendingStudentRows.length,
    professorCursos.length,
    professorTurmas.length,
    snapshot.alunos.length,
    snapshot.avaliacoes.length,
    snapshot.conteudos.length,
    snapshot.cursos.length,
    studentApprovedCourseCount
  ]);

  const profileCourseItems = useMemo(
    () =>
      approvedStudentRows.map((item) => ({
        id: item.id,
        title: item.curso,
        meta: `${item.turma} - solicitada em ${formatDate(item.dataSolicitacao)}`,
        badge: item.notaFinal > 0 ? `Nota ${formatGrade(item.notaFinal)}` : "Ativa"
      })),
    [approvedStudentRows]
  );

  function solicitarSaida(tipo) {
    setConfirmacaoSessao(
      tipo === "demo"
        ? {
            title: "Sair do modo demo?",
            description: "A sessão demo será encerrada e você volta para o login.",
            confirmLabel: "Sair do demo",
            onConfirm: () => onDemoModeExit("/login")
          }
        : {
            title: "Encerrar sessão?",
            description: "Você será desconectado e voltará para a home pública.",
            confirmLabel: "Sair",
            onConfirm: () => onLogout("/")
          }
    );
  }

  function confirmarSaida() {
    const acao = confirmacaoSessao?.onConfirm;
    setConfirmacaoSessao(null);
    acao?.();
  }

  return (
    <div className="workspace-app">
      {confirmacaoSessao ? (
        <ConfirmacaoSessaoModal
          confirmLabel={confirmacaoSessao.confirmLabel}
          description={confirmacaoSessao.description}
          onCancel={() => setConfirmacaoSessao(null)}
          onConfirm={confirmarSaida}
          title={confirmacaoSessao.title}
        />
      ) : null}

      {isProfileOpen ? (
        <ModalPerfilWorkspace
          itensCursos={profileCourseItems}
          fatos={profileFacts}
          destaques={profileHighlights}
          ehAluno={isStudent}
          abaInicial={abaPerfilInicial}
          aoFechar={() => setIsProfileOpen(false)}
          perfil={role}
          iniciaisUsuario={userInitials}
          nomeUsuario={usuario.nome}
          usuario={usuario}
          onSessionExpired={onSessionExpired}
          onUsuarioAtualizado={onUsuarioAtualizado}
        />
      ) : null}

      <LayoutWorkspace
        usuario={usuario}
        secaoAtual={activeSection}
        sections={navSections}
        cursos={role === "Coordenador" ? cursosDaSecaoCursos : snapshot.cursos}
        modulos={role === "Coordenador" ? modulosDaSecaoModulos : snapshot.modulos}
        cursoAbertoTitulo={
          (role === "Coordenador" || role === "Admin") && activeSection === "cursos" && route.param
            ? (role === "Coordenador" ? coordenadorCursos : snapshot.cursos).find((curso) => curso.id === Number(route.param))?.titulo || null
            : null
        }
        onNavigate={onNavigate}
        onAbrirPerfil={() => abrirPerfil("informacoes")}
        onLogoutClick={() => solicitarSaida(isDemoMode && canDisableDemoMode ? "demo" : "sessao")}
        xpAluno={xpAluno}
        contadorChamadosAbertos={contadorChamadosAbertos}
      >
        {!isDashboard && !ocultarHeroGenerico ? (
          <header className="workspace-hero">
            <div className="workspace-hero__meta">
              <h1>{sectionMeta.title}</h1>
              <p>{sectionMeta.description}</p>
            </div>
            {mostrarBuscaCursosProfessor ? (
              <CampoBuscaCursos onChange={setBuscaCursosProfessor} valor={buscaCursosProfessor} />
            ) : null}
          </header>
        ) : null}

        {exibirCargaInicial ? (
          <div aria-busy="true" aria-live="polite" role="status">
            <PanelCard description="Buscando seus cursos e atividades para montar o painel." title="Carregando o painel" />
          </div>
        ) : null}

        {error ? (
          <div className="workspace-erro-carga">
            <InlineMessage tone="error">{error}</InlineMessage>
            <Botao
              className="linha-icone-texto"
              onClick={() => setRefreshKey((current) => current + 1)}
              tamanho="pequeno"
              type="button"
              variante="secundario"
            >
              <TbRefresh aria-hidden="true" size={15} /> Tentar novamente
            </Botao>
          </div>
        ) : null}

        {status !== "loading" || hasData ? (
          <ErrorBoundary key={`${activeSection}-${route.param || ""}`}>
            {showOverviewCards ? (
              <section className="metric-grid">
                {overviewCards.map((card) => (
                  <article className="metric-card" key={card.label}>
                    <span>{card.label}</span>
                    <strong>{card.value}</strong>
                    <small>{card.detail}</small>
                  </article>
                ))}
              </section>
            ) : null}

            {activeSection === "dashboard" ? (
              isProfessor ? (
                <DashboardProfessor
                  avaliacoes={snapshot.avaliacoes}
                  conteudos={snapshot.conteudos}
                  cursos={professorCursos}
                  modulos={snapshot.modulos}
                  onMudarSecao={(secao) => onNavigate(`/app/${secao}`)}
                  onNavigate={onNavigate}
                  usuario={usuario}
                />
              ) : role === "Admin" ? (
                <DashboardAdmin
                  alunos={snapshot.alunos}
                  chamadosAbertos={chamadosAbertos}
                  coordenadores={snapshot.coordenadores}
                  cursos={snapshot.cursos}
                  matriculas={matriculaRows}
                  onMudarSecao={(secao) => onNavigate(`/app/${secao}`)}
                  onNavigate={onNavigate}
                  onSessionExpired={onSessionExpired}
                  professores={snapshot.professores}
                  usuario={usuario}
                />
              ) : role === "Coordenador" ? (
                <DashboardCoordenador
                  chamadosAbertos={chamadosAbertos}
                  cursos={coordenadorCursos}
                  matriculas={matriculaRows}
                  onAbrirCurso={(cursoId) => onNavigate(`/app/cursos/${cursoId}`)}
                  onMudarSecao={(secao) => onNavigate(`/app/${secao}`)}
                  onNavigate={onNavigate}
                  onSessionExpired={onSessionExpired}
                  professores={snapshot.professores}
                  turmas={coordenadorTurmas}
                  usuario={usuario}
                />
              ) : (
                <DashboardAluno
                  avaliacoes={snapshot.avaliacoes}
                  conteudos={snapshot.conteudos}
                  matriculas={matriculaRows}
                  modulos={snapshot.modulos}
                  onMudarSecao={(secao) => onNavigate(`/app/${secao}`)}
                  progressos={snapshot.progressos}
                  usuario={usuario}
                />
              )
            ) : null}

            {activeSection === "meus-cursos" ? (
              <SecaoCursosAluno
                avaliacoes={snapshot.avaliacoes}
                conteudos={snapshot.conteudos}
                cursoIdSelecionado={route.param ? Number(route.param) : null}
                cursos={snapshot.cursos}
                matriculaIdsComPagamentoPendente={matriculaIdsComPagamentoPendente}
                matriculas={snapshot.matriculas}
                modulos={snapshot.modulos}
                onNavigate={onNavigate}
                onSessionExpired={onSessionExpired}
                progressos={snapshot.progressos}
                turmas={snapshot.turmas}
              />
            ) : null}

            {activeSection === "alunos" ? (
              <SecaoAlunos
                alunos={snapshot.alunos}
                cursos={snapshot.cursos}
                matriculas={snapshot.matriculas}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
                usuario={usuario}
              />
            ) : null}

            {activeSection === "professores" ? (
              <SecaoProfessores
                cursos={snapshot.cursos}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
                professores={snapshot.professores}
                turmas={snapshot.turmas}
              />
            ) : null}

            {activeSection === "coordenadores" ? (
              <SecaoCoordenadores
                coordenadores={snapshot.coordenadores}
                cursos={snapshot.cursos}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
              />
            ) : null}

            {activeSection === "cursos" ? (
              <SecaoCursos
                avaliacaoIdSelecionada={route.subsecao === "avaliacoes" && route.subparam ? Number(route.subparam) : null}
                coordenadores={snapshot.coordenadores}
                cursoIdSelecionado={route.param ? Number(route.param) : null}
                cursos={cursosDaSecaoCursos}
                ehAdmin={role === "Admin"}
                ehCoordenador={role === "Coordenador"}
                matriculas={snapshot.matriculas}
                moduloIdSelecionado={route.subsecao === "modulos" && route.subparam ? Number(route.subparam) : null}
                modulos={snapshot.modulos}
                onNavigate={onNavigate}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
                professores={snapshot.professores}
              />
            ) : null}

            {activeSection === "chamados" ? (
              <SecaoChamados
                usuario={usuario}
                ehAdmin={role === "Admin"}
                coordenadores={snapshot.coordenadores}
                cursos={snapshot.cursos}
                chamadoIdSelecionado={route.param ? Number(route.param) : null}
                onAbrirConfiguracaoAssistente={() => abrirPerfil("configuracoes")}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
              />
            ) : null}

            {activeSection === "conteudos" ? (
              isProfessor ? (
                <SecaoConteudosProfessor
                  buscaCursos={buscaCursosProfessor}
                  avaliacoes={snapshot.avaliacoes}
                  conteudos={snapshot.conteudos}
                  cursoIdSelecionado={route.param ? Number(route.param) : null}
                  cursos={snapshot.cursos}
                  moduloIdSelecionado={route.subsecao === "modulos" && route.subparam ? Number(route.subparam) : null}
                  modulos={snapshot.modulos}
                  onNavigate={onNavigate}
                  onRefresh={() => setRefreshKey((current) => current + 1)}
                  onSessionExpired={onSessionExpired}
                  turmas={snapshot.turmas}
                  usuario={usuario}
                />
              ) : (
                <SecaoConteudosAluno
                  avaliacoes={snapshot.avaliacoes}
                  conteudos={snapshot.conteudos}
                  cursoIdSelecionado={route.param ? Number(route.param) : null}
                  cursos={snapshot.cursos}
                  matriculaIdsComPagamentoPendente={matriculaIdsComPagamentoPendente}
                  matriculas={snapshot.matriculas}
                  moduloIdSelecionado={route.subsecao === "modulos" && route.subparam ? Number(route.subparam) : null}
                  modulos={snapshot.modulos}
                  onNavigate={onNavigate}
                  onRefresh={() => setRefreshKey((current) => current + 1)}
                  onSessionExpired={onSessionExpired}
                  progressos={snapshot.progressos}
                  turmas={snapshot.turmas}
                />
              )
            ) : null}

            {activeSection === "avaliacoes" ? (
              isProfessor ? (
                <SecaoAvaliacoesProfessor
                  buscaCursos={buscaCursosProfessor}
                  avaliacoes={snapshot.avaliacoes}
                  conteudos={snapshot.conteudos}
                  cursoIdSelecionado={route.param ? Number(route.param) : null}
                  cursos={snapshot.cursos}
                  modulos={snapshot.modulos}
                  onNavigate={onNavigate}
                  onRefresh={() => setRefreshKey((current) => current + 1)}
                  onSessionExpired={onSessionExpired}
                  turmas={snapshot.turmas}
                  usuario={usuario}
                />
              ) : isStudent ? (
                <SecaoAvaliacoesAluno
                  avaliacoes={snapshot.avaliacoes}
                  cursoIdSelecionado={route.param ? Number(route.param) : null}
                  cursos={snapshot.cursos}
                  matriculas={snapshot.matriculas}
                  onNavigate={onNavigate}
                  onRefresh={() => setRefreshKey((current) => current + 1)}
                  onSessionExpired={onSessionExpired}
                />
              ) : null
            ) : null}

            {activeSection === "matriculas" ? (
              <SecaoMatriculas
                cursos={snapshot.cursos}
                ehAluno={isStudent}
                linhasMatriculas={matriculaRows}
                onNavigate={onNavigate}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
                usuario={usuario}
              />
            ) : null}

            {activeSection === "cursos-matriculados" ? (
              <SecaoMeusCursosMatriculados
                cursos={snapshot.cursos}
                linhasMatriculas={matriculaRows}
                onNavigate={onNavigate}
                onRefresh={() => setRefreshKey((current) => current + 1)}
                onSessionExpired={onSessionExpired}
              />
            ) : null}

            {activeSection === "certificados" ? (
              <SecaoCertificados
                avaliacoes={snapshot.avaliacoes}
                matriculaRows={matriculaRows}
                onSessionExpired={onSessionExpired}
                progressos={snapshot.progressos}
                usuario={usuario}
              />
            ) : null}

            {activeSection === "turmas" && isProfessor ? (
              <SecaoTurmasProfessor cursoPorId={cursoByIdParaTurmas} onSessionExpired={onSessionExpired} />
            ) : null}
          </ErrorBoundary>
        ) : null}
      </LayoutWorkspace>
    </div>
  );
}

function ConfirmacaoSessaoModal({ confirmLabel, description, onCancel, onConfirm, title }) {
  const refCartaoModal = useFocusTrap();

  useEffect(() => {
    function fecharComEsc(evento) {
      if (evento.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", fecharComEsc);
    return () => document.removeEventListener("keydown", fecharComEsc);
  }, [onCancel]);

  return (
    <div
      className="content-form-modal session-confirmation-modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
      role="presentation"
    >
      <div
        ref={refCartaoModal}
        aria-label={title}
        aria-modal="true"
        className="content-form-modal__card content-form-modal__card--compact"
        role="dialog"
      >
        <PanelCard description={description} title={title}>
          <div className="session-confirmation-modal__actions">
            <Botao onClick={onCancel} variante="fantasma">
              Cancelar
            </Botao>
            <Botao onClick={onConfirm} variante="perigo">
              <MdLogout aria-hidden="true" size={15} /> {confirmLabel}
            </Botao>
          </div>
        </PanelCard>
      </div>
    </div>
  );
}

function cursoEstaAtivo(curso) {
  if (typeof curso.ativo === "boolean") {
    return curso.ativo;
  }

  const status = String(curso.statusCurso ?? curso.status ?? "").trim().toLowerCase();
  if (!status) {
    return true;
  }

  return !["inativo", "inativa", "arquivado", "arquivada", "cancelado", "cancelada"].includes(status);
}
