import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import FaixaBaixarApp from "../components/FaixaBaixarApp.jsx";
import JanelaBaixarApp from "../components/JanelaBaixarApp.jsx";
import RodapePublico from "../components/RodapePublico.jsx";
import BarraLateral from "./workspace/BarraLateral.jsx";
import PaginaBaixarApp from "./PaginaBaixarApp.jsx";
import { APP_ANDROID, APP_WINDOWS } from "../data/apps.js";
import { readRoute } from "../lib/router.js";

const RELEASES = "https://github.com/Krigor-10/Plataforma_Ensino_4-Semestre/releases/latest/download/";

// docs/historico/baixar-app (02/12/2026): onde o aluno baixa o app pelo site.
describe("Baixar o app", () => {
  test("links apontam para a Release mais nova do GitHub, com nome fixo", () => {
    expect(APP_ANDROID.url).toBe(`${RELEASES}CodeRyse.apk`);
    expect(APP_WINDOWS.url).toBe(`${RELEASES}CodeRyse-Academy-Setup.exe`);
  });

  test("rota publica /baixar", () => {
    expect(readRoute("/baixar")).toEqual({ kind: "baixar" });
  });

  test("pagina /baixar: Android com QR, Windows e passo a passo dos dois", () => {
    render(<PaginaBaixarApp hasSession={false} isDemoMode={false} onNavigate={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 1, name: "Baixe o app da CodeRyse" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Baixar APK" })).toHaveAttribute("href", APP_ANDROID.url);
    expect(screen.getByRole("link", { name: "Baixar instalador" })).toHaveAttribute("href", APP_WINDOWS.url);
    expect(screen.getByRole("img", { name: /QR code/ })).toBeInTheDocument();

    const android = screen.getByRole("region", { name: "Como instalar no Android" });
    expect(within(android).getAllByRole("listitem")).toHaveLength(4);
    expect(android).toHaveTextContent("apps desconhecidos");
    const windows = screen.getByRole("region", { name: "Como instalar no Windows" });
    expect(windows).toHaveTextContent("Executar assim mesmo");
  });

  test("faixa da Home: baixa direto e \"Como instalar\" leva para /baixar", async () => {
    const onNavigate = vi.fn();
    const usuario = userEvent.setup();
    render(<FaixaBaixarApp onNavigate={onNavigate} />);

    expect(screen.getByRole("heading", { level: 2, name: "Estude também pelo celular" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Baixar para Android" })).toHaveAttribute("href", APP_ANDROID.url);
    expect(screen.getByRole("link", { name: "Baixar para Windows" })).toHaveAttribute("href", APP_WINDOWS.url);

    await usuario.click(screen.getByRole("button", { name: "Como instalar" }));
    expect(onNavigate).toHaveBeenCalledWith("/baixar");
  });

  test("rodape publico ganha a coluna Apps", async () => {
    const onNavigate = vi.fn();
    const usuario = userEvent.setup();
    render(<RodapePublico onNavigate={onNavigate} />);

    const apps = screen.getByRole("navigation", { name: "Apps" });
    expect(within(apps).getByRole("link", { name: "App para Android" })).toHaveAttribute("href", APP_ANDROID.url);
    expect(within(apps).getByRole("link", { name: "App para Windows" })).toHaveAttribute("href", APP_WINDOWS.url);
    await usuario.click(within(apps).getByRole("button", { name: "Como instalar" }));
    expect(onNavigate).toHaveBeenCalledWith("/baixar");
  });

  test("janela de escolha: Android e Windows, Fechar e Como instalar", async () => {
    const onFechar = vi.fn();
    const onNavigate = vi.fn();
    const usuario = userEvent.setup();
    render(<JanelaBaixarApp onFechar={onFechar} onNavigate={onNavigate} />);

    const janela = screen.getByRole("dialog");
    expect(within(janela).getByRole("heading", { name: "Baixar o app da CodeRyse" })).toBeInTheDocument();
    expect(within(janela).getByRole("link", { name: "Baixar APK" })).toHaveAttribute("href", APP_ANDROID.url);
    expect(within(janela).getByRole("link", { name: "Baixar instalador" })).toHaveAttribute("href", APP_WINDOWS.url);

    await usuario.click(within(janela).getByRole("link", { name: "Como instalar" }));
    expect(onFechar).toHaveBeenCalledTimes(1);
    expect(onNavigate).toHaveBeenCalledWith("/baixar");

    await usuario.click(within(janela).getByRole("button", { name: "Fechar" }));
    expect(onFechar).toHaveBeenCalledTimes(2);
  });

  function renderBarra(tipoUsuario) {
    return render(
      <BarraLateral
        aberta={false}
        onAbrirPerfil={vi.fn()}
        onFechar={vi.fn()}
        onLogoutClick={vi.fn()}
        onNavigate={vi.fn()}
        secaoAtual="dashboard"
        sections={[{ key: "dashboard", label: "Dashboard" }]}
        usuario={{ nome: "Pessoa Teste", tipoUsuario }}
      />
    );
  }

  test("barra lateral: so o Aluno ve \"Baixar o app\", que abre a janela", async () => {
    const usuario = userEvent.setup();
    renderBarra("Aluno");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Baixar o app" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Celular Android");

    await usuario.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("barra lateral: Professor nao ve o item", () => {
    renderBarra("Professor");
    expect(screen.queryByRole("button", { name: "Baixar o app" })).not.toBeInTheDocument();
  });
});
