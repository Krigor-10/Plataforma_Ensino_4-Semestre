import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { DashboardAdmin, gerarDadosPorMes } from "./DashboardAdmin.jsx";
import { apiRequest } from "../../lib/api.js";

vi.mock("../../lib/api.js", async () => {
  const real = await vi.importActual("../../lib/api.js");
  return { ...real, apiRequest: vi.fn() };
});

const HOJE = new Date(2026, 11, 1, 12, 0, 0); // 01/12/2026

function renderDashboard(props = {}) {
  return render(
    <DashboardAdmin
      alunos={[]}
      coordenadores={[]}
      cursos={[]}
      hoje={HOJE}
      matriculas={[]}
      onMudarSecao={vi.fn()}
      onNavigate={vi.fn()}
      onSessionExpired={vi.fn()}
      professores={[]}
      usuario={{ nome: "Admin Teste" }}
      {...props}
    />
  );
}

// PROMPT-agente-tela-inscricoes.md, item 9 + docs/historico/dashboards (01/12): a taxa
// de conclusão (concluiram/inscritos de GET /Cursos/inscricoes, sem período)
// agora se chama "Conclusão dos alunos" e o cartão é clicável.
describe("DashboardAdmin - KPI 'Conclusão dos alunos'", () => {
  beforeEach(() => {
    apiRequest.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("soma concluiram/inscritos de todos os cursos de GET /Cursos/inscricoes", async () => {
    apiRequest.mockImplementation((url) => {
      if (url === "/Cursos/inscricoes") {
        return Promise.resolve([
          { cursoId: 1, inscritos: 5, comecaram: 5, concluiram: 4 },
          { cursoId: 2, inscritos: 2, comecaram: 2, concluiram: 1 }
        ]);
      }
      return Promise.resolve([]);
    });

    renderDashboard();

    // (4 + 1) / (5 + 2) = 71,4% arredondado pra 71%.
    expect(await screen.findByText("71%")).toBeInTheDocument();
    expect(screen.getByText("Conclusão dos alunos")).toBeInTheDocument();
    expect(screen.queryByText("Conversão")).not.toBeInTheDocument();
  });

  test("sem nenhum inscrito, mostra 0% em vez de quebrar", async () => {
    renderDashboard();

    expect(await screen.findByRole("button", { name: "Conclusão dos alunos: 0%" })).toBeInTheDocument();
  });
});

describe("DashboardAdmin - vendas e Precisa da sua atenção (docs/historico/dashboards, 01/12)", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  test("Vendas do mês soma a receita do mês (cursos + tentativas extras) com o filtro de=1º dia", async () => {
    apiRequest.mockImplementation((url) => {
      if (url === "/Cursos/inscricoes?de=2026-12-01") {
        return Promise.resolve([
          { cursoId: 1, receita: 29.9, receitaTentativasExtras: 9.9 },
          { cursoId: 2, receita: 59.9, receitaTentativasExtras: 0 }
        ]);
      }
      return Promise.resolve([]);
    });

    renderDashboard();

    // 29,90 + 9,90 + 59,90 = 99,70; o cartão é estreito e mostra sem centavos.
    expect(await screen.findByRole("button", { name: /^Vendas em dezembro: R\$\s100$/ })).toBeInTheDocument();
  });

  test("lista curso para publicar, chamados abertos e pagamentos pendentes; sem Acesso rápido", async () => {
    apiRequest.mockImplementation((url) => {
      if (url === "/Cursos/inscricoes") {
        return Promise.resolve([{ cursoId: 3, titulo: "Python", inscritos: 1, concluiram: 0, pendentes: 2 }]);
      }
      return Promise.resolve([]);
    });
    const onNavigate = vi.fn();

    renderDashboard({
      chamadosAbertos: [
        { id: 7, assunto: 2, criadoEm: "2026-11-29T12:00:00Z" },
        { id: 8, assunto: 2, criadoEm: "2026-11-30T12:00:00Z" }
      ],
      cursos: [{ id: 5, titulo: "Engenharia de Software", modeloCurso: 1, situacao: "Encerrado" }],
      onNavigate
    });

    expect(await screen.findByText("2 pagamentos pendentes")).toBeInTheDocument();
    expect(screen.getByText("Engenharia de Software foi encerrado pelo coordenador")).toBeInTheDocument();
    expect(screen.getByText("2 chamados abertos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aguardando publicação: 1" })).toBeInTheDocument();
    expect(screen.queryByText("Acesso rápido")).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: /Abrir curso/ }));
    expect(onNavigate).toHaveBeenCalledWith("/app/cursos/5");
  });
});

// Antes a janela terminava no mês do último registro: "Inscrições" ia de jun a
// nov e "Novos alunos" de mai a out, os dois rotulados "últimos 6 meses".
describe("gerarDadosPorMes", () => {
  test("termina no mês atual, mesmo sem registro recente", () => {
    const dados = gerarDadosPorMes([{ data: "2026-10-15T10:00:00" }], (item) => item.data, HOJE);
    expect(dados.map((item) => item.mes)).toEqual(["Jul", "Ago", "Set", "Out", "Nov", "Dez"]);
    expect(dados.map((item) => item.total)).toEqual([0, 0, 0, 1, 0, 0]);
  });
});
