import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import FaixaSituacaoCertificado from "./FaixaSituacaoCertificado.jsx";

// Item 3 da auditoria de 28/11 (docs/auditorias/AUDITORIA-MELHORIAS-WEB-
// 2026-11-28.md, decisoes G.3-G.6): o aluno ve o que falta para o
// certificado direto na tela do curso.
function status(situacao, pendencia = "", extras = {}) {
  return { matriculaId: 7, cursoId: 1, situacao, pendenciasCertificado: pendencia ? [pendencia] : [], ...extras };
}

describe("FaixaSituacaoCertificado", () => {
  afterEach(() => window.localStorage.clear());

  test("avaliacao pendente: mostra o que falta e leva para as avaliacoes", async () => {
    const onIrParaAvaliacoes = vi.fn();
    render(
      <FaixaSituacaoCertificado
        onIrParaAvaliacoes={onIrParaAvaliacoes}
        status={status("AvaliacaoPendente", "Falta 1 avaliação (prova/exercício) para concluir o curso.")}
      />
    );

    expect(screen.getByText(/Você concluiu os conteúdos/)).toBeInTheDocument();
    expect(screen.getByText(/Falta 1 avaliação/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Ir para avaliações/ }));
    expect(onIrParaAvaliacoes).toHaveBeenCalled();
  });

  test("aguardando o professor e o coordenador", () => {
    render(<FaixaSituacaoCertificado status={status("AguardandoConclusaoProfessor")} />);
    expect(screen.getByText(/o professor e o coordenador encerrarem o curso/)).toBeInTheDocument();
  });

  test("aguardando so o coordenador", () => {
    render(<FaixaSituacaoCertificado status={status("AguardandoEncerramento")} />);
    expect(screen.getByText(/quando o coordenador encerrar o curso/)).toBeInTheDocument();
  });

  test("nota abaixo de 7 sem tentativa: botao Falar com o suporte", async () => {
    const onFalarComSuporte = vi.fn();
    render(<FaixaSituacaoCertificado onFalarComSuporte={onFalarComSuporte} status={status("NotaAbaixoDoMinimo")} />);

    expect(screen.getByText(/não há mais tentativas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Falar com o suporte/ }));
    expect(onFalarComSuporte).toHaveBeenCalled();
  });

  test("nota abaixo de 7 com tentativa liberada: orienta a refazer", () => {
    render(<FaixaSituacaoCertificado status={status("NotaAbaixoDoMinimo")} temTentativaLiberada />);
    expect(screen.getByText(/Refaça uma avaliação com tentativa liberada/)).toBeInTheDocument();
  });

  test("emitido: parabens, botao do certificado e brilho so na 1a vez", () => {
    const { container, unmount } = render(<FaixaSituacaoCertificado onVerCertificado={vi.fn()} status={status("Emitido")} />);

    expect(screen.getByText(/Certificado emitido!/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ver meu certificado/ })).toBeInTheDocument();
    expect(container.querySelector(".faixa-certificado-celebrar")).not.toBeNull();
    unmount();

    const segunda = render(<FaixaSituacaoCertificado status={status("Emitido")} />);
    expect(segunda.container.querySelector(".faixa-certificado-celebrar")).toBeNull();
  });

  test("em andamento, revogado ou sem status: sem faixa", () => {
    const { container, rerender } = render(<FaixaSituacaoCertificado status={status("EmAndamento")} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FaixaSituacaoCertificado status={status("Emitido", "", { certificadoRevogadoEm: "2026-11-01" })} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FaixaSituacaoCertificado status={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  test("ocultarEmitido e ocultarAvaliacaoPendente escondem a faixa", () => {
    const { container, rerender } = render(<FaixaSituacaoCertificado ocultarEmitido status={status("Emitido")} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<FaixaSituacaoCertificado ocultarAvaliacaoPendente status={status("AvaliacaoPendente", "Falta 1 avaliação")} />);
    expect(container).toBeEmptyDOMElement();
  });
});
