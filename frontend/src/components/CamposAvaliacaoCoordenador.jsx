/* Campos da avaliacao do curso pelo coordenador (item 1 da auditoria de
   28/11, docs/auditorias/AUDITORIA-MELHORIAS-WEB-2026-11-28.md): usados no
   Encerrar curso, no Devolver ao professor e na edicao pelo autor. A
   avaliacao e OPCIONAL; se algum texto for preenchido, a nota (0 a 10) passa
   a ser obrigatoria - mesma regra do servidor (Models/FeedbackCurso.cs). */

import { TAMANHO_MAXIMO_TEXTO_AVALIACAO } from "../lib/avaliacaoCoordenador.js";

export default function CamposAvaliacaoCoordenador({ desabilitado = false, idPrefixo, onChange, valor }) {
  function alterar(campo, novoValor) {
    onChange({ ...valor, [campo]: novoValor });
  }

  return (
    <div className="campos-avaliacao-coordenador">
      <div className="campo campos-avaliacao-coordenador__nota">
        <label className="campo__rotulo" htmlFor={`${idPrefixo}-nota`}>
          Nota do curso (0 a 10)
        </label>
        <input
          className="campo__entrada"
          disabled={desabilitado}
          id={`${idPrefixo}-nota`}
          inputMode="decimal"
          max={10}
          min={0}
          onChange={(event) => alterar("nota", event.target.value)}
          placeholder="Ex.: 8,5"
          step={0.5}
          type="number"
          value={valor.nota}
        />
      </div>

      {[
        ["pontosPositivos", "Pontos positivos", "O que ficou bom no curso?"],
        ["pontosMelhoria", "Pontos de melhoria", "O que pode melhorar na próxima versão?"],
        ["observacoes", "Observações", "Algo mais para o professor?"]
      ].map(([campo, rotulo, dica]) => (
        <div className="campo" key={campo}>
          <label className="campo__rotulo" htmlFor={`${idPrefixo}-${campo}`}>
            {rotulo}
          </label>
          <textarea
            className="campo__entrada"
            disabled={desabilitado}
            id={`${idPrefixo}-${campo}`}
            maxLength={TAMANHO_MAXIMO_TEXTO_AVALIACAO}
            onChange={(event) => alterar(campo, event.target.value)}
            placeholder={dica}
            rows={2}
            value={valor[campo]}
          />
        </div>
      ))}
    </div>
  );
}
