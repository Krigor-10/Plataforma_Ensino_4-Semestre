import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import NotificacoesScreen from "../NotificacoesScreen.jsx";
import { AssistenteProvider } from "../../../components/chatbot/AssistenteContexto.jsx";
import { apiRequest } from "../../../lib/api.js";

jest.mock("../../../lib/api.js", () => {
  const { ApiError } = jest.requireActual("../../../../../shared/apiClient.js");
  return { apiRequest: jest.fn(), ApiError };
});

const NOTIFICACOES = [
  { id: 1, tipo: "ChamadoNovaMensagem", titulo: "Chamado respondido", mensagem: "A equipe respondeu.", link: "/chamados/15", lida: false, criadoEm: "2026-11-27T10:00:00Z" },
  { id: 2, tipo: "CertificadoEmitido", titulo: "Certificado emitido", mensagem: "Parabéns!", link: "/app/certificados", lida: false, criadoEm: "2026-11-26T10:00:00Z" }
];

// Fase 3 do chatbot: notificacao de chamado abre o chamado no Assistente.
describe("NotificacoesScreen - notificacao de chamado", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    apiRequest.mockImplementation((rota) => Promise.resolve(rota === "/Notificacoes" ? NOTIFICACOES : null));
  });

  test("tocar na notificacao de chamado abre o chamado e marca como lida", async () => {
    const abrirChamado = jest.fn();
    await render(
      <AssistenteProvider value={{ perguntar: jest.fn(), abrirChamado }}>
        <NotificacoesScreen onNotificacoesAtualizadas={jest.fn()} onSessionExpired={jest.fn()} />
      </AssistenteProvider>
    );

    await fireEvent.press(await screen.findByText("Chamado respondido"));

    expect(abrirChamado).toHaveBeenCalledWith(15);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/Notificacoes/1/lida", { method: "PUT" }));
  });

  test("notificacao comum so marca como lida", async () => {
    const abrirChamado = jest.fn();
    await render(
      <AssistenteProvider value={{ perguntar: jest.fn(), abrirChamado }}>
        <NotificacoesScreen onNotificacoesAtualizadas={jest.fn()} onSessionExpired={jest.fn()} />
      </AssistenteProvider>
    );

    await fireEvent.press(await screen.findByText("Certificado emitido"));

    expect(abrirChamado).not.toHaveBeenCalled();
  });
});
