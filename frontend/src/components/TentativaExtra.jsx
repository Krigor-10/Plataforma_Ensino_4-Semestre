import { useState } from "react";
import { TbAlertCircle, TbCreditCard, TbRefresh } from "react-icons/tb";
import Botao from "./Botao.jsx";
import Modal from "./Modal.jsx";
import { InlineMessage } from "./Primitives.jsx";
import { ApiError } from "../lib/api.js";
import { formatMoney } from "../lib/format.js";
import { comprarTentativaExtra } from "../lib/tentativaExtraApi.js";

/* Tentativa extra paga (30/11, docs/historico/tentativa-extra/PROPOSTA-tentativa-
   extra-paga-2026-11-30.md). O servidor ja manda pronto na avaliacao do
   aluno: reprovada, podeComprarTentativaExtra, precoTentativaExtra,
   tentativasExtrasCompradas e maximoTentativasExtras. */

export function AvisoReprovadaTentativaExtra({ avaliacao, onComprar }) {
  const compradas = Number(avaliacao.tentativasExtrasCompradas || 0);
  const maximo = Number(avaliacao.maximoTentativasExtras || 2);

  return (
    <div className="aviso-tentativa-extra" role="status">
      <div className="aviso-tentativa-extra__texto">
        <strong>Você ficou abaixo de 7,0 e usou todas as tentativas.</strong>
        <span>
          {avaliacao.podeComprarTentativaExtra
            ? `Compre uma nova tentativa para melhorar sua nota (vale a maior nota). Antes, revise os conteúdos em que você mais errou. · Tentativas extras: ${compradas} de ${maximo}`
            : compradas >= maximo
              ? `Você já usou as ${maximo} tentativas extras desta avaliação.`
              : "O período desta avaliação já foi encerrado."}
        </span>
      </div>
      {avaliacao.podeComprarTentativaExtra ? (
        <Botao onClick={() => onComprar(avaliacao)} tamanho="pequeno" variante="primario">
          <TbRefresh aria-hidden="true" size={14} /> Comprar nova tentativa · {formatMoney(avaliacao.precoTentativaExtra)}
        </Botao>
      ) : null}
    </div>
  );
}

export default function ModalCompraTentativaExtra({ avaliacao, onComprada, onFechar, onSessionExpired }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  if (!avaliacao) {
    return null;
  }

  const numero = Number(avaliacao.tentativasExtrasCompradas || 0) + 1;
  const maximo = Number(avaliacao.maximoTentativasExtras || 2);

  async function confirmar() {
    setEnviando(true);
    setErro("");

    try {
      await comprarTentativaExtra(avaliacao.id);
      await onComprada?.(avaliacao);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErro(err.message || "Não foi possível comprar a tentativa agora.");
      setEnviando(false);
    }
  }

  return (
    <Modal
      className="modal-confirmacao-compra"
      onFechar={enviando ? () => {} : onFechar}
      titulo="Comprar nova tentativa"
      rodape={
        <footer className="modal-rodape">
          <Botao disabled={enviando} onClick={onFechar} variante="secundario">
            Cancelar
          </Botao>
          <Botao disabled={enviando} onClick={confirmar} variante="primario">
            <TbCreditCard aria-hidden="true" size={14} /> {enviando ? "Confirmando..." : "Confirmar compra"}
          </Botao>
        </footer>
      }
    >
      <div className="modal-confirmacao-compra__cabecalho-textos">
        <h3 className="modal-confirmacao-compra__titulo">{avaliacao.titulo}</h3>
        <p className="modal-tentativa-extra__detalhe">
          Tentativa extra {numero} de {maximo} · vale a maior nota entre todas as suas tentativas.
        </p>
      </div>

      <div className="modal-confirmacao-compra__total">
        <span>Total</span>
        <strong>{formatMoney(avaliacao.precoTentativaExtra)}</strong>
      </div>

      <p className="modal-confirmacao-compra__aviso">
        <TbAlertCircle aria-hidden="true" size={16} />
        Pagamento simulado — ambiente acadêmico, nenhuma cobrança real é feita.
      </p>

      {erro ? <InlineMessage tone="error">{erro}</InlineMessage> : null}
    </Modal>
  );
}
