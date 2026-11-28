import { useEffect, useState } from "react";
import { TbCertificate, TbHeadset, TbTrophy } from "react-icons/tb";
import Botao from "./Botao.jsx";
import FaixaAcoesCurso from "./FaixaAcoesCurso.jsx";

/* Faixa de situacao do certificado nas telas do aluno (trilha, Avaliacoes e
   Progresso do curso) - item 3 da auditoria de 28/11 (docs/auditorias/
   AUDITORIA-MELHORIAS-WEB-2026-11-28.md, secao 3.4 + decisoes G.3-G.6).
   O aluno ve o que falta para o certificado sem abrir a tela Certificados.
   A situacao vem PRONTA do servidor (GET /Certificados/status); este
   componente so escolhe o texto e o botao. `children` sao os botoes da
   propria tela (ex.: "Continuar"), que continuam a direita. */

const CHAVE_CELEBRADO = "coderyse:certificado-celebrado:";

function jaCelebrou(matriculaId) {
  try {
    return window.localStorage.getItem(`${CHAVE_CELEBRADO}${matriculaId}`) === "1";
  } catch {
    return true;
  }
}

function marcarCelebrado(matriculaId) {
  try {
    window.localStorage.setItem(`${CHAVE_CELEBRADO}${matriculaId}`, "1");
  } catch {
    // sem localStorage: so nao guarda que ja celebrou
  }
}

function montarFaixaCertificado(status, { temTentativaLiberada = false, ocultarAvaliacaoPendente = false } = {}) {
  if (!status || status.certificadoRevogadoEm) {
    return null;
  }

  const pendencia = status.pendenciasCertificado?.[0] || "";

  switch (status.situacao) {
    case "Emitido":
      return {
        tipo: "emitido",
        dica: (
          <>
            <strong>🏆 Certificado emitido!</strong> Parabéns, você concluiu o curso.
          </>
        )
      };
    case "Disponivel":
      return { tipo: "emitido", dica: <strong>🏆 Seu certificado está disponível.</strong> };
    case "AvaliacaoPendente":
      if (ocultarAvaliacaoPendente) return null;
      return {
        tipo: "avaliacoes",
        dica: (
          <>
            <strong>Você concluiu os conteúdos.</strong> {pendencia}
          </>
        )
      };
    case "AguardandoCorrecao":
      return { tipo: "info", dica: pendencia };
    case "NotaAbaixoDoMinimo":
      return temTentativaLiberada
        ? {
            tipo: "avaliacoes",
            dica: (
              <>
                <strong>Sua nota final está abaixo de 7,00.</strong> Refaça uma avaliação com tentativa liberada para subir a nota.
              </>
            )
          }
        : {
            tipo: "suporte",
            dica: (
              <>
                <strong>Sua nota final ficou abaixo de 7,00</strong> e não há mais tentativas. Fale com o suporte para ver as opções.
              </>
            )
          };
    case "AguardandoConclusaoProfessor":
      return {
        tipo: "info",
        dica: (
          <>
            <strong>Você cumpriu tudo!</strong> O certificado sai quando o professor e o coordenador encerrarem o curso.
          </>
        )
      };
    case "AguardandoEncerramento":
      return {
        tipo: "info",
        dica: (
          <>
            <strong>Você cumpriu tudo!</strong> O certificado sai quando o coordenador encerrar o curso.
          </>
        )
      };
    default:
      // EmAndamento / AguardandoPagamento: o proprio "Continuar" e as telas
      // de pagamento ja orientam - sem faixa de certificado.
      return null;
  }
}

export default function FaixaSituacaoCertificado({
  children,
  status,
  temTentativaLiberada = false,
  ocultarAvaliacaoPendente = false,
  ocultarEmitido = false,
  onIrParaAvaliacoes,
  onVerCertificado,
  onFalarComSuporte
}) {
  const faixa = montarFaixaCertificado(status, { temTentativaLiberada, ocultarAvaliacaoPendente });
  const visivel = faixa && !(ocultarEmitido && faixa.tipo === "emitido") ? faixa : null;
  const matriculaId = status?.matriculaId;
  const [celebrar, setCelebrar] = useState(false);

  // Animacao discreta so na 1a vez que o aluno ve o certificado emitido
  // (guardado por matricula no navegador).
  useEffect(() => {
    if (visivel?.tipo === "emitido" && matriculaId && !jaCelebrou(matriculaId)) {
      setCelebrar(true);
      marcarCelebrado(matriculaId);
    }
  }, [visivel?.tipo, matriculaId]);

  const botaoSituacao =
    visivel?.tipo === "emitido" && onVerCertificado ? (
      <Botao className="linha-icone-texto" key="certificado" onClick={onVerCertificado} tamanho="pequeno" variante="primario">
        <TbCertificate aria-hidden="true" size="1rem" /> Ver meu certificado
      </Botao>
    ) : visivel?.tipo === "avaliacoes" && onIrParaAvaliacoes ? (
      <Botao className="linha-icone-texto" key="avaliacoes" onClick={onIrParaAvaliacoes} tamanho="pequeno" variante="primario">
        <TbTrophy aria-hidden="true" size="1rem" /> Ir para avaliações
      </Botao>
    ) : visivel?.tipo === "suporte" && onFalarComSuporte ? (
      <Botao className="linha-icone-texto" key="suporte" onClick={onFalarComSuporte} tamanho="pequeno" variante="secundario">
        <TbHeadset aria-hidden="true" size="1rem" /> Falar com o suporte
      </Botao>
    ) : null;

  const conteudo = (
    <FaixaAcoesCurso dica={visivel?.dica || null}>
      {children}
      {botaoSituacao}
    </FaixaAcoesCurso>
  );

  return celebrar ? <div className="faixa-certificado-celebrar">{conteudo}</div> : conteudo;
}
