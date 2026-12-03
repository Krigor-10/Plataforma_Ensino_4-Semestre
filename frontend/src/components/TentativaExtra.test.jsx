import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import ModalCompraTentativaExtra, { AvisoReprovadaTentativaExtra } from "./TentativaExtra.jsx";
import { comprarTentativaExtra } from "../lib/tentativaExtraApi.js";
import { obterDisponibilidadeAvaliacao } from "../pages/workspace/SecoesAluno.jsx";

vi.mock("../lib/tentativaExtraApi.js", () => ({
  comprarTentativaExtra: vi.fn()
}));

// Tentativa extra paga (30/11, docs/historico/tentativa-extra/).
function avaliacaoReprovada(sobrescritas = {}) {
  return {
    id: 7,
    titulo: "Prova Final",
    tipoAvaliacao: 2,
    totalQuestoes: 3,
    tentativasRestantes: 0,
    reprovada: true,
    podeComprarTentativaExtra: true,
    precoTentativaExtra: 9.9,
    tentativasExtrasCompradas: 0,
    maximoTentativasExtras: 2,
    ...sobrescritas
  };
}

describe("Tentativa extra paga", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("a avaliacao reprovada deixa de aparecer como Concluida", () => {
    expect(obterDisponibilidadeAvaliacao(avaliacaoReprovada())).toMatchObject({ label: "Reprovada", tone: "danger", podeRealizar: false });
    expect(obterDisponibilidadeAvaliacao(avaliacaoReprovada({ reprovada: false })).label).toBe("Concluída");
  });

  test("o aviso mostra o botao com o preco e o contador de extras", async () => {
    const onComprar = vi.fn();
    render(<AvisoReprovadaTentativaExtra avaliacao={avaliacaoReprovada()} onComprar={onComprar} />);

    expect(screen.getByText(/Tentativas extras: 0 de 2/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Comprar nova tentativa · R\$\s9,90/ }));
    expect(onComprar).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
  });

  test("depois das 2 extras o aviso explica e nao tem botao", () => {
    render(
      <AvisoReprovadaTentativaExtra
        avaliacao={avaliacaoReprovada({ podeComprarTentativaExtra: false, tentativasExtrasCompradas: 2 })}
        onComprar={vi.fn()}
      />
    );

    expect(screen.getByText("Você já usou as 2 tentativas extras desta avaliação.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  test("confirmar a compra chama a API e avisa quem abriu", async () => {
    comprarTentativaExtra.mockResolvedValue({ id: 1, numero: 1 });
    const onComprada = vi.fn();
    render(<ModalCompraTentativaExtra avaliacao={avaliacaoReprovada()} onComprada={onComprada} onFechar={vi.fn()} />);

    expect(screen.getByText(/Tentativa extra 1 de 2/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Confirmar compra/ }));

    await waitFor(() => expect(onComprada).toHaveBeenCalled());
    expect(comprarTentativaExtra).toHaveBeenCalledWith(7);
  });

  test("erro na compra mostra a mensagem do servidor", async () => {
    comprarTentativaExtra.mockRejectedValue(new Error("Esta tentativa extra já foi comprada."));
    render(<ModalCompraTentativaExtra avaliacao={avaliacaoReprovada()} onComprada={vi.fn()} onFechar={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /Confirmar compra/ }));
    expect(await screen.findByText("Esta tentativa extra já foi comprada.")).toBeInTheDocument();
  });
});
