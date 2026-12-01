const { app, BrowserWindow, session, shell } = require("electron");
const path = require("path");

// O app desktop nao tem interface propria: ele abre uma janela Electron
// carregando a mesma SPA React ja servida pelo backend .NET em wwwroot,
// junto com a API, no mesmo host/porta (sem CORS, sem duplicar o gateway).
// O padrao aponta pra producao (Azure) porque e o que vai dentro do
// instalador distribuido pra usuario final (nao te acesso a localhost
// dele) — pra rodar em dev contra o backend local, defina DESKTOP_APP_URL
// (ver desktop/README.md).
const APP_URL = process.env.DESKTOP_APP_URL || "https://app-coderyse-academy.azurewebsites.net";
const ORIGEM_APP = new URL(APP_URL).origin;
const ICONE = path.join(__dirname, "build", "icon.png");
const PAGINA_OFFLINE = path.join(__dirname, "offline.html");

// Busca de CEP do cadastro e da tela de Coordenadores (useConsultaCep.js).
// E a unica origem externa que a SPA chama; sem ela na CSP o CEP nao
// preenche o endereco no desktop.
const ORIGENS_EXTERNAS_API = ["https://viacep.com.br"];

// Codigo -3 (ERR_ABORTED) aparece em navegacao cancelada/redirecionada e
// nao e falta de conexao.
const ERRO_NAVEGACAO_ABORTADA = -3;

function criarJanelaPrincipal() {
  const janela = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: "CodeRyse Academy",
    icon: ICONE,
    backgroundColor: "#0e0e14",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // Materiais de conteudo do tipo "Link" abrem via target="_blank" na SPA.
  // A partir do Electron 14, window.open/target="_blank" e negado por padrao
  // quando nao ha um handler - sem isso, o clique nao faz nada.
  janela.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  // Restringe navegacao de topo a origem do proprio app (defesa em profundidade
  // complementar a CSP abaixo, que so cobre carregamento de recursos).
  janela.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== ORIGEM_APP) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  // Sem internet (ou servidor fora do ar) a janela ficava em branco: mostra
  // uma tela local com "Tentar novamente", que volta sozinha quando a
  // conexao retorna.
  janela.webContents.on("did-fail-load", (_event, codigo, descricao, urlComFalha, ehQuadroPrincipal) => {
    if (!ehQuadroPrincipal || codigo === ERRO_NAVEGACAO_ABORTADA) return;
    if (!urlComFalha.startsWith(ORIGEM_APP)) return;
    janela.loadFile(PAGINA_OFFLINE, { query: { url: APP_URL, erro: descricao } });
  });

  janela.loadURL(APP_URL);
}

// Camada extra de defesa em profundidade (contextIsolation/nodeIntegration/
// sandbox acima ja bloqueiam o risco classico de Electron - acesso a Node a
// partir do renderer). Sem CSP, um XSS na SPA ainda poderia carregar
// script/recurso de qualquer origem; isso restringe a origem propria mesmo
// nesse cenario. 'unsafe-inline' em style-src e necessario porque a SPA usa
// style={{}} inline extensivamente (React) e framer-motion tambem injeta
// estilo inline em runtime.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${ORIGENS_EXTERNAS_API.join(" ")}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'"
].join("; ");

app.whenReady().then(() => {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    // A CSP vale so para as paginas da plataforma; respostas de outras
    // origens (ex.: viacep) passam como vieram.
    if (!details.url.startsWith(ORIGEM_APP)) {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        "Content-Security-Policy": [CSP]
      }
    });
  });

  criarJanelaPrincipal();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      criarJanelaPrincipal();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
