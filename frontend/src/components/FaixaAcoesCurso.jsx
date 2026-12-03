import { TbInfoCircle } from "react-icons/tb";

/* Faixa logo abaixo do cartao do curso (CartaoCursoModulo variante media) -
   docs/historico/TelaConteudosProfessor/PROMPT-agente-cabecalho-curso-5-telas.md, item
   1.2. A esquerda, uma frase curta de orientacao ("Proximo passo: ...",
   motivo da trava); a direita, os botoes da tela (no maximo 1 primario).
   Sem dica e sem botoes, nao desenha nada. */
export default function FaixaAcoesCurso({ children, dica }) {
  const temBotoes = Array.isArray(children) ? children.some(Boolean) : Boolean(children);

  if (!dica && !temBotoes) {
    return null;
  }

  return (
    <div className={`faixa-acoes-curso${dica ? "" : " faixa-acoes-curso--sem-dica"}`}>
      {dica ? (
        <p className="faixa-acoes-curso__dica">
          <TbInfoCircle aria-hidden="true" className="faixa-acoes-curso__icone" size={18} />
          <span>{dica}</span>
        </p>
      ) : null}
      {temBotoes ? <div className="faixa-acoes-curso__botoes">{children}</div> : null}
    </div>
  );
}
