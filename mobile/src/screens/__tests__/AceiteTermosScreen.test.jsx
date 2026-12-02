import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import AceiteTermosScreen from "../AceiteTermosScreen.jsx";
import { apiRequest } from "../../lib/api.js";

jest.mock("../../lib/api.js", () => {
  class ApiError extends Error {
    constructor(mensagem, status) {
      super(mensagem);
      this.status = status;
    }
  }
  return { ApiError, apiRequest: jest.fn() };
});

async function renderizar() {
  const props = { onAceito: jest.fn(), onSair: jest.fn(), onSessionExpired: jest.fn() };
  await render(<AceiteTermosScreen {...props} />);
  return props;
}

// docs/termos (02/12/2026): tela de aceite no app, antes do Inicio.
describe("AceiteTermosScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Aceitar so funciona com a caixa marcada e grava no servidor", async () => {
    apiRequest.mockResolvedValue({ termosPendentes: false, termosVersaoVigente: "1.0" });
    const { onAceito } = await renderizar();

    await fireEvent.press(screen.getByText("Aceitar e continuar"));
    expect(apiRequest).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("checkbox"));
    await fireEvent.press(screen.getByText("Aceitar e continuar"));

    await waitFor(() => expect(onAceito).toHaveBeenCalledWith({ termosPendentes: false, termosVersaoVigente: "1.0" }));
    expect(apiRequest).toHaveBeenCalledWith("/Auth/aceitar-termos", { method: "POST" });
  });

  test("os cartoes abrem /termos e /privacidade do site; Sair desconecta", async () => {
    const abrir = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { onSair } = await renderizar();

    await fireEvent.press(screen.getByLabelText("Termos de Uso"));
    await fireEvent.press(screen.getByLabelText("Política de Privacidade"));
    expect(abrir).toHaveBeenCalledWith("https://app-coderyse-academy.azurewebsites.net/termos");
    expect(abrir).toHaveBeenCalledWith("https://app-coderyse-academy.azurewebsites.net/privacidade");

    await fireEvent.press(screen.getByText("Sair"));
    expect(onSair).toHaveBeenCalledTimes(1);
  });

  test("se o servidor falhar, mostra o erro e continua na tela", async () => {
    apiRequest.mockRejectedValue(new Error("Servidor indisponível"));
    const { onAceito } = await renderizar();

    await fireEvent.press(screen.getByRole("checkbox"));
    await fireEvent.press(screen.getByText("Aceitar e continuar"));

    expect(await screen.findByText("Servidor indisponível")).toBeTruthy();
    expect(onAceito).not.toHaveBeenCalled();
  });
});
