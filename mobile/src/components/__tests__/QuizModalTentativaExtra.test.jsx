import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import QuizModal from "../QuizModal.jsx";
import { apiRequest } from "../../lib/api.js";

jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("../../lib/api.js", () => {
  const { ApiError } = jest.requireActual("../../../../shared/apiClient.js");
  return { apiRequest: jest.fn(), ApiError, obterTokenValido: jest.fn(() => Promise.resolve("token")) };
});
jest.mock("../../lib/haptics.js", () => ({ hapticErro: jest.fn(), hapticSelecao: jest.fn(), hapticSucesso: jest.fn(), hapticToqueLeve: jest.fn() }));

// Tentativa extra paga (30/11, docs/historico/tentativa-extra/).
const PROVA_REPROVADA = {
  id: 9,
  titulo: "Prova Final",
  tipoAvaliacao: 2,
  totalQuestoes: 3,
  tentativasPermitidas: 1,
  tentativasRealizadas: 1,
  tentativasRestantes: 0,
  melhorNota: 4,
  reprovada: true,
  podeComprarTentativaExtra: true,
  precoTentativaExtra: 9.9,
  tentativasExtrasCompradas: 0,
  maximoTentativasExtras: 2
};

describe("QuizModal - tentativa extra paga", () => {
  beforeEach(() => apiRequest.mockReset());

  test("reprovada mostra o botao de compra; confirmar compra libera o Iniciar", async () => {
    apiRequest.mockResolvedValue({ id: 1, numero: 1 });
    const onConcluido = jest.fn();
    await render(<QuizModal avaliacao={PROVA_REPROVADA} onConcluido={onConcluido} onFechar={jest.fn()} visivel />);

    expect(screen.getByText("Você ficou abaixo de 7,0 e usou todas as tentativas.")).toBeTruthy();
    await fireEvent.press(screen.getByText(/Comprar nova tentativa · R\$\s9,90/));
    expect(screen.getByText(/Tentativa extra 1 de 2/)).toBeTruthy();
    await fireEvent.press(screen.getByText("Confirmar compra"));

    await waitFor(() => expect(onConcluido).toHaveBeenCalled());
    expect(apiRequest).toHaveBeenCalledWith("/TentativasExtras", { method: "POST", body: JSON.stringify({ avaliacaoId: 9 }) });
    expect(screen.getByText("Iniciar avaliação")).toBeTruthy();
  });

  test("depois das 2 extras nao oferece compra", async () => {
    await render(
      <QuizModal
        avaliacao={{ ...PROVA_REPROVADA, podeComprarTentativaExtra: false, tentativasExtrasCompradas: 2, tentativasPermitidas: 3, tentativasRealizadas: 3 }}
        onFechar={jest.fn()}
        visivel
      />
    );

    expect(screen.getByText("Você já usou as 2 tentativas extras desta avaliação.")).toBeTruthy();
    expect(screen.queryByText(/Comprar nova tentativa/)).toBeNull();
  });
});
