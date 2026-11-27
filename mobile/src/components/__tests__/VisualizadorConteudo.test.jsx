import { render, screen } from "@testing-library/react-native";
import VisualizadorConteudo from "../VisualizadorConteudo.jsx";

jest.mock("expo-video", () => ({ useVideoPlayer: jest.fn(), VideoView: () => null }));
jest.mock("../VisualizadorPdf", () => () => null);
jest.mock("../../lib/abrirArquivoSeguro", () => ({ abrirArquivoSeguro: jest.fn() }));
jest.mock("../../lib/api.js", () => ({ obterTokenValido: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

// Teste do app em 27/11: aula Texto (corpoTexto) nao tinha como ser lida no
// celular - agora abre no visualizador e conclui ao abrir, como imagem/PDF.
describe("VisualizadorConteudo - aula de texto", () => {
  const AULA = { id: 7, titulo: "Aula 1", tipoConteudo: 1, corpoTexto: "Bem-vindo ao curso.\nSegundo paragrafo." };

  test("mostra o texto e marca a aula como concluida ao abrir", async () => {
    const onConcluir = jest.fn();

    await render(<VisualizadorConteudo conteudo={AULA} jaConcluido={false} onConcluir={onConcluir} onFechar={jest.fn()} url={null} visivel />);

    expect(screen.getByText(/Bem-vindo ao curso\./)).toBeTruthy();
    expect(screen.getByText("Aula 1")).toBeTruthy();
    expect(onConcluir).toHaveBeenCalledWith(7);
  });

  test("aula ja concluida nao marca de novo", async () => {
    const onConcluir = jest.fn();

    await render(<VisualizadorConteudo conteudo={AULA} jaConcluido onConcluir={onConcluir} onFechar={jest.fn()} url={null} visivel />);

    expect(screen.getByText(/Bem-vindo ao curso\./)).toBeTruthy();
    expect(onConcluir).not.toHaveBeenCalled();
  });
});
