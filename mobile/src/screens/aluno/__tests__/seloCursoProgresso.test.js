jest.mock("@react-navigation/native", () => ({ useNavigation: () => ({ addListener: jest.fn(() => jest.fn()), navigate: jest.fn() }) }));
jest.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Success: "success", Error: "error" },
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  notificationAsync: jest.fn()
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const { obterSeloCurso } = require("../ProgressoScreen.jsx");

// Teste do app em 27/11: certificado revogado pelo Admin aparecia como
// "Em andamento" no cartao do curso da aba Progresso.
describe("obterSeloCurso", () => {
  test("revogado tem selo proprio; emitido e em andamento continuam iguais", () => {
    expect(obterSeloCurso("Revogado", 100).rotulo).toBe("Certificado revogado");
    expect(obterSeloCurso("Emitido", 100).rotulo).toBe("🏆 Certificado");
    expect(obterSeloCurso("EmAndamento", 40).rotulo).toBe("Em andamento");
    expect(obterSeloCurso("EmAndamento", 0).rotulo).toBe("Não iniciado");
  });
});
