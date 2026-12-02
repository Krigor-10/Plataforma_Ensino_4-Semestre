import { useCallback, useEffect, useState } from "react";
import JanelaAceiteTermos from "./components/JanelaAceiteTermos.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { RouteGate } from "./components/Primitives.jsx";
import TooltipGlobal from "./components/TooltipGlobal.jsx";
import { AssistenteChatbotProvider } from "./hooks/useAssistenteChatbot.jsx";
import { ToastProvider } from "./hooks/useToast.jsx";
import CadastroScreen from "./pages/CadastroScreen.jsx";
import EsqueciSenhaScreen from "./pages/EsqueciSenhaScreen.jsx";
import LoginScreen from "./pages/LoginScreen.jsx";
import RedefinirSenhaScreen from "./pages/RedefinirSenhaScreen.jsx";
import NotFoundScreen from "./pages/NotFoundScreen.jsx";
import PaginaBaixarApp from "./pages/PaginaBaixarApp.jsx";
import PaginaLegal from "./pages/PaginaLegal.jsx";
import PublicHome from "./pages/PublicHome.jsx";
import CatalogoPublico from "./pages/CatalogoPublico.jsx";
import VerificarCertificadoScreen from "./pages/VerificarCertificadoScreen.jsx";
import WorkspaceScreen from "./pages/WorkspaceScreen.jsx";
import { disableDemoMode, isDemoModeLocked, readDemoMode } from "./lib/demoMode.js";
import AssistenteVisitante from "./components/chatbot/AssistenteVisitante.jsx";
import { limparBloqueiosScroll } from "./hooks/useBloqueioScroll.js";
import { apiRequest } from "./lib/api.js";
import { applyPageMetadata } from "./lib/pageMetadata.js";
import { navigate, readRoute } from "./lib/router.js";
import { clearSession, persistSession, readSession } from "./lib/session.js";
import { termosPendentes } from "./data/termos.js";

const SECOES_COM_CURSO_ABERTO_PARA_ASSISTENTE = new Set(["conteudos", "avaliacoes", "meus-cursos"]);

export default function App() {
  const [route, setRoute] = useState(() => readRoute());
  const [session, setSession] = useState({ token: "", refreshToken: "", user: null });
  const [sessionReady, setSessionReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(() => readDemoMode());
  const canDisableDemoMode = !isDemoModeLocked();
  const [chamadoParaAbrirId, setChamadoParaAbrirId] = useState(null);

  useEffect(() => {
    readSession().then((sessaoSalva) => {
      setSession(sessaoSalva);
      setSessionReady(true);
    });
  }, []);

  useEffect(() => {
    function syncRoute() {
      setRoute(readRoute());
    }

    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);

  useEffect(() => {
    applyPageMetadata(route.kind);
  }, [route.kind]);

  useEffect(() => {
    if (sessionReady && route.kind === "app" && !session.user) {
      navigate("/login", setRoute, { replace: true });
    }
  }, [sessionReady, route.kind, session.user]);

  useEffect(() => {
    if (
      sessionReady &&
      session.user &&
      (route.kind === "login" || route.kind === "cadastro" || route.kind === "esqueci-senha" || route.kind === "redefinir-senha")
    ) {
      navigate("/app", setRoute, { replace: true });
    }
  }, [sessionReady, route.kind, session.user]);

  function handleNavigate(path, options) {
    navigate(path, setRoute, options);
  }

  // Notificacao de chamado ("/chamados/:id", sino). Aluno so tem onde mostrar
  // isso no painel do Assistente CodeRyse (ver AssistenteChatbotProvider), por
  // isso normaliza pro dashboard e guarda o id num estado separado pra
  // sobreviver a essa troca de rota. Admin/Coordenador tem uma tela de
  // verdade (SecaoChamados, em /app/chamados/:id).
  useEffect(() => {
    if (route.kind !== "chamado") return;

    if (session.user?.tipoUsuario === "Aluno") {
      setChamadoParaAbrirId(Number(route.chamadoId));
      navigate("/app", setRoute, { replace: true });
    } else if (session.user?.tipoUsuario === "Admin" || session.user?.tipoUsuario === "Coordenador") {
      navigate(`/app/chamados/${route.chamadoId}`, setRoute, { replace: true });
    } else {
      navigate("/app", setRoute, { replace: true });
    }
  }, [route, session.user]);

  function handleSessionStart(nextSession) {
    persistSession(nextSession);
    setSession(nextSession);
    handleNavigate("/app", { replace: true });
  }

  function handleDemoModeExit(nextPath = "/login") {
    limparBloqueiosScroll();
    clearSession();
    setSession({ token: "", user: null });
    setIsDemoMode(disableDemoMode());
    handleNavigate(nextPath, { replace: true });
  }

  function handleUsuarioAtualizado(usuarioAtualizado) {
    setSession((atual) => {
      const proximaSessao = { ...atual, user: { ...atual.user, ...usuarioAtualizado } };
      persistSession(proximaSessao);
      return proximaSessao;
    });
  }

  // useCallback aqui nao e so otimizacao: onSessionExpired (derivado disso
  // logo abaixo) e dependencia do useEffect de carregamento do workspace.
  // Sem referencia estavel, esse efeito refaz todas as chamadas de API a
  // cada navegacao entre menus da Sidebar, porque o App re-renderiza a cada
  // troca de rota.
  const handleLogout = useCallback(
    (nextPath = "/") => {
      if (!isDemoMode && session.refreshToken) {
        apiRequest("/Auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken: session.refreshToken })
        }).catch(() => {});
      }

      limparBloqueiosScroll();
      clearSession();
      setSession({ token: "", user: null });
      navigate(nextPath, setRoute, { replace: true });
    },
    [isDemoMode, session.refreshToken]
  );

  const handleSessionExpired = useCallback(() => handleLogout("/login"), [handleLogout]);

  const mostrarAssistente = !isDemoMode && route.kind === "app" && session.user?.tipoUsuario === "Aluno";
  // Assistente do visitante (sem login; pendencia 14 de 30/11): Home, Entrar
  // e Cadastro. Ele mesmo pergunta ao servidor se o Admin deixou ligado.
  const mostrarAssistenteVisitante = !isDemoMode && !session.user && ["home", "catalogo", "login", "cadastro"].includes(route.kind);
  const contextoAssistente = mostrarAssistente
    ? {
        tela: route.section || "dashboard",
        cursoId: SECOES_COM_CURSO_ABERTO_PARA_ASSISTENTE.has(route.section) && route.param ? Number(route.param) : null,
        cursoTitulo: null
      }
    : null;

  let content;

  if (!sessionReady && route.kind === "app") {
    content = <RouteGate title="Preparando o acesso" text="Verificando sua sessão." />;
  } else if (route.kind === "app" && !session.user) {
    content = <RouteGate title="Preparando o acesso" text="Abrindo a tela de login da CodeRyse." />;
  } else if (
    session.user &&
    (route.kind === "login" || route.kind === "cadastro" || route.kind === "esqueci-senha" || route.kind === "redefinir-senha")
  ) {
    content = <RouteGate title="Voltando ao painel" text="Sua sessão já está ativa no ambiente React." />;
  } else if (route.kind === "login") {
    content = (
      <LoginScreen
        canDisableDemoMode={canDisableDemoMode}
        isDemoMode={isDemoMode}
        onDemoModeExit={handleDemoModeExit}
        onNavigate={handleNavigate}
        onSessionStart={handleSessionStart}
      />
    );
  } else if (route.kind === "cadastro") {
    content = <CadastroScreen isDemoMode={isDemoMode} onNavigate={handleNavigate} cursoId={route.cursoId} />;
  } else if (route.kind === "esqueci-senha") {
    content = <EsqueciSenhaScreen onNavigate={handleNavigate} />;
  } else if (route.kind === "redefinir-senha") {
    content = <RedefinirSenhaScreen token={route.token} onNavigate={handleNavigate} />;
  } else if (route.kind === "verificar") {
    content = <VerificarCertificadoScreen codigo={route.codigo} onNavigate={handleNavigate} />;
  } else if (route.kind === "app" && session.user) {
    // Janela obrigatoria dos Termos (docs/termos, 02/12/2026): por cima do
    // painel, para todos os perfis, ate aceitar a versao vigente.
    const precisaAceitarTermos = !isDemoMode && termosPendentes(session.user);
    content = (
      <>
        <WorkspaceScreen
          canDisableDemoMode={canDisableDemoMode}
          isDemoMode={isDemoMode}
          onDemoModeExit={handleDemoModeExit}
          route={route}
          usuario={session.user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
          onUsuarioAtualizado={handleUsuarioAtualizado}
        />
        {precisaAceitarTermos ? (
          <JanelaAceiteTermos
            onAceito={(usuario) => handleUsuarioAtualizado({ termosPendentes: false, termosVersaoVigente: usuario?.termosVersaoVigente })}
            onSair={() => handleLogout("/login")}
            onSessionExpired={handleSessionExpired}
          />
        ) : null}
      </>
    );
  } else if (route.kind === "chamado") {
    content = <RouteGate title="Abrindo chamado" text="Levando você até o chamado de suporte." />;
  } else if (route.kind === "catalogo") {
    content = <CatalogoPublico hasSession={Boolean(session.user)} isDemoMode={isDemoMode} onNavigate={handleNavigate} />;
  } else if (route.kind === "termos" || route.kind === "privacidade") {
    content = (
      <PaginaLegal documento={route.kind} hasSession={Boolean(session.user)} isDemoMode={isDemoMode} onNavigate={handleNavigate} />
    );
  } else if (route.kind === "baixar") {
    content = <PaginaBaixarApp hasSession={Boolean(session.user)} isDemoMode={isDemoMode} onNavigate={handleNavigate} />;
  } else if (route.kind === "notfound") {
    content = <NotFoundScreen onNavigate={handleNavigate} />;
  } else {
    content = <PublicHome hasSession={Boolean(session.user)} isDemoMode={isDemoMode} onNavigate={handleNavigate} />;
  }

  // So a troca de "kind" (ex.: login -> app) deve remontar a arvore inteira.
  // Nao incluir route.section/param aqui: manter o WorkspaceScreen como a
  // mesma instancia React durante a navegacao entre menus da Sidebar evita
  // reload total do painel (Sidebar recriada + refetch de todos os dados).
  const chaveLimite = route.kind;

  return (
    <ToastProvider temAssistenteAtivo={mostrarAssistente || mostrarAssistenteVisitante}>
      <AssistenteChatbotProvider
        ativo={mostrarAssistente}
        contexto={contextoAssistente}
        onNavigate={handleNavigate}
        usuarioId={session.user?.id ?? null}
        chamadoInicialId={chamadoParaAbrirId}
        onChamadoInicialConsumido={() => setChamadoParaAbrirId(null)}
      >
        <ErrorBoundary key={chaveLimite}>{content}</ErrorBoundary>
        {mostrarAssistenteVisitante ? <AssistenteVisitante onNavigate={handleNavigate} /> : null}
        <TooltipGlobal />
      </AssistenteChatbotProvider>
    </ToastProvider>
  );
}
