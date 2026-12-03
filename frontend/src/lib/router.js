import { startTransition } from "react";

export function readRoute(pathname = window.location.pathname) {
  const normalized = normalizePath(pathname || "/");
  const segments = normalized.split("/").filter(Boolean);

  if (normalized === "/" || normalized === "/index.html") {
    return { kind: "home" };
  }

  // Catalogo completo do visitante (docs/historico/home-publica).
  if (normalized === "/cursos") {
    return { kind: "catalogo" };
  }

  // Termos de Uso e Politica de Privacidade (docs/termos, 02/12/2026).
  if (normalized === "/termos") {
    return { kind: "termos" };
  }

  if (normalized === "/privacidade") {
    return { kind: "privacidade" };
  }

  // Download do app Android e do app para Windows (docs/historico/baixar-app, 02/12/2026).
  if (normalized === "/baixar") {
    return { kind: "baixar" };
  }

  if (segments[0] === "login") {
    return { kind: "login" };
  }

  if (segments[0] === "cadastro") {
    return { kind: "cadastro", cursoId: segments[1] || null };
  }

  if (segments[0] === "esqueci-senha") {
    return { kind: "esqueci-senha" };
  }

  if (segments[0] === "redefinir-senha") {
    return { kind: "redefinir-senha", token: segments[1] || "" };
  }

  if (segments[0] === "verificar") {
    return { kind: "verificar", codigo: segments[1] || "" };
  }

  // Link das notificacoes de chamado de suporte (sino) - hoje so o Aluno tem
  // onde mostrar isso (painel do Assistente CodeRyse); ver App.jsx.
  if (segments[0] === "chamados") {
    return { kind: "chamado", chamadoId: segments[1] || null };
  }

  if (segments[0] === "app") {
    return {
      kind: "app",
      section: segments[1] || "dashboard",
      param: segments[2] || null,
      subsecao: segments[3] || null,
      subparam: segments[4] || null
    };
  }

  return { kind: "notfound" };
}

// Tela anterior dentro do app (pendencia 2 de 02/12): o "Voltar" da grade
// de Cursos do Admin/Coordenador volta para onde a pessoa estava.
const CHAVE_ROTA_ANTERIOR = "coderyse:rota-anterior";

export function rotaAnterior() {
  try {
    return sessionStorage.getItem(CHAVE_ROTA_ANTERIOR);
  } catch {
    return null;
  }
}

export function navigate(path, setRoute, options = {}) {
  const target = normalizePath(path);
  const method = options.replace ? "replaceState" : "pushState";
  const atual = window.location.pathname;
  if (!options.replace && atual !== target) {
    try {
      sessionStorage.setItem(CHAVE_ROTA_ANTERIOR, atual);
    } catch {
      // sem sessionStorage: o Voltar cai no Panorama
    }
  }
  window.history[method](null, "", target);

  startTransition(() => {
    setRoute(readRoute(target));
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function normalizePath(path) {
  if (!path || path === "/") {
    return "/";
  }

  return `/${path.replace(/^\/+/, "").replace(/\/+$/, "")}`;
}
