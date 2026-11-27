import { ApiError } from "../../../../shared/apiClient.js";
import {
  dentroDoPrazoDeReabertura,
  dividirNegrito,
  enviarMensagem,
  extrairChamadoDoLink,
  montarContextoTela,
  rotaDoAppParaAcao
} from "../chatbot.js";
import { ROUTES } from "../routes.js";
import { apiRequest } from "../api.js";

jest.mock("../api.js", () => {
  const { ApiError: ErroReal } = jest.requireActual("../../../../shared/apiClient.js");
  return { apiRequest: jest.fn(), ApiError: ErroReal };
});

// Fase 3 do chatbot (docs/chatbot/fases/FASE-3-mobile-chat-aluno.md).
describe("rotaDoAppParaAcao", () => {
  test("cada rota permitida do assistente leva a uma aba do app", () => {
    expect(rotaDoAppParaAcao("dashboard")).toBe(ROUTES.INICIO);
    expect(rotaDoAppParaAcao("conteudos")).toBe(ROUTES.CONTEUDOS);
    expect(rotaDoAppParaAcao("cursos-matriculados")).toBe(ROUTES.CONTEUDOS);
    expect(rotaDoAppParaAcao("matriculas")).toBe(ROUTES.CONTEUDOS);
    expect(rotaDoAppParaAcao("avaliacoes")).toBe(ROUTES.AVALIACOES);
    expect(rotaDoAppParaAcao("meus-cursos")).toBe(ROUTES.PROGRESSO);
    expect(rotaDoAppParaAcao("certificados")).toBe(ROUTES.CERTIFICADOS);
    expect(rotaDoAppParaAcao("chamados")).toBeNull();
  });
});

describe("montarContextoTela", () => {
  test("le a aba e o curso aberto do estado do navegador", () => {
    const estado = {
      index: 0,
      routes: [
        {
          name: ROUTES.ALUNO_TABS,
          state: { index: 1, routes: [{ name: ROUTES.INICIO }, { name: ROUTES.CONTEUDOS, params: { cursoId: "42" } }] }
        }
      ]
    };
    expect(montarContextoTela(estado)).toEqual({ tela: "conteudos", cursoId: 42, cursoTitulo: null, plataforma: "app" });
  });

  test("sem estado (abas ainda nao navegadas) cai no inicio", () => {
    expect(montarContextoTela({ index: 0, routes: [{ name: ROUTES.ALUNO_TABS }] }).tela).toBe("dashboard");
    expect(montarContextoTela(undefined).tela).toBe("dashboard");
  });

  test("catalogo vira 'matriculas', como no web", () => {
    expect(montarContextoTela({ index: 1, routes: [{ name: ROUTES.ALUNO_TABS }, { name: ROUTES.CATALOGO }] }).tela).toBe("matriculas");
  });
});

describe("extrairChamadoDoLink / dividirNegrito / prazo", () => {
  test("link de notificacao de chamado", () => {
    expect(extrairChamadoDoLink("/chamados/15")).toBe(15);
    expect(extrairChamadoDoLink("/app/cursos/2")).toBeNull();
    expect(extrairChamadoDoLink(null)).toBeNull();
  });

  test("negrito markdown vira partes", () => {
    expect(dividirNegrito("A **Prova final** esta bloqueada")).toEqual([
      { negrito: false, texto: "A " },
      { negrito: true, texto: "Prova final" },
      { negrito: false, texto: " esta bloqueada" }
    ]);
  });

  test("reabrir so ate 7 dias depois de resolvido", () => {
    const agora = new Date("2026-11-27T12:00:00Z").getTime();
    expect(dentroDoPrazoDeReabertura({ status: 3, resolvidoEm: "2026-11-22T12:00:00Z" }, agora)).toBe(true);
    expect(dentroDoPrazoDeReabertura({ status: 3, resolvidoEm: "2026-11-10T12:00:00Z" }, agora)).toBe(false);
    expect(dentroDoPrazoDeReabertura({ status: 2, resolvidoEm: null }, agora)).toBe(false);
  });
});

describe("enviarMensagem", () => {
  beforeEach(() => apiRequest.mockReset());

  test("pede sem streaming e devolve a resposta", async () => {
    apiRequest.mockResolvedValue({ conversaId: 1, mensagemId: 2, texto: "Oi", acoes: [] });
    const resultado = await enviarMensagem({ texto: "Olá", contexto: { tela: "dashboard" } });
    expect(resultado).toEqual({ ok: true, resposta: { conversaId: 1, mensagemId: 2, texto: "Oi", acoes: [] } });
    expect(apiRequest).toHaveBeenCalledWith("/Chatbot/mensagens?stream=false", expect.objectContaining({ method: "POST" }));
  });

  test("chat desligado (503 com codigo) vira indisponibilidade", async () => {
    apiRequest.mockRejectedValue(new ApiError("O assistente está desligado.", 503, "desligado"));
    expect(await enviarMensagem({ texto: "Olá" })).toEqual({ ok: false, codigo: "desligado", mensagem: "O assistente está desligado." });
  });

  test("429 do limite por hora", async () => {
    apiRequest.mockRejectedValue(new ApiError("x", 429));
    expect((await enviarMensagem({ texto: "Olá" })).codigo).toBe("limite_hora");
  });

  test("401 sobe para a tela sair da conta", async () => {
    apiRequest.mockRejectedValue(new ApiError("Sessão encerrada.", 401));
    await expect(enviarMensagem({ texto: "Olá" })).rejects.toThrow("Sessão encerrada.");
  });
});
