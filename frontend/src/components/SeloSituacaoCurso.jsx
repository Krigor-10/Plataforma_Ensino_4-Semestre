import { TbLock } from "react-icons/tb";
import Insignia from "./Insignia.jsx";
import { rotuloSituacaoCurso, SITUACAO_CURSO, situacaoDoCurso, varianteSituacaoCurso } from "../lib/situacaoCurso.js";

/* Selo de situacao do curso (decisao D10 da auditoria de 26/11): o mesmo
   texto e cor em todas as telas (grades do Admin, coordenador e professor,
   painel do curso). A situacao vem do servidor (curso.situacao).
   `visaoCoordenador` (pedido de 28/11): para o proprio coordenador, o
   "Concluído · aguardando coordenador" vira "Concluído · aguardando seu
   encerramento" - mesma cor, so o texto fala com quem precisa agir. */
export default function SeloSituacaoCurso({ className, curso, visaoCoordenador = false }) {
  const situacao = situacaoDoCurso(curso);
  const rotulo =
    visaoCoordenador && situacao === SITUACAO_CURSO.AGUARDANDO_COORDENADOR
      ? "Concluído · aguardando seu encerramento"
      : rotuloSituacaoCurso(situacao);

  return (
    <Insignia
      className={className}
      texto={
        situacao === SITUACAO_CURSO.ENCERRADO ? (
          <>
            <TbLock aria-hidden="true" size={12} /> {rotulo}
          </>
        ) : (
          rotulo
        )
      }
      variante={varianteSituacaoCurso(situacao)}
    />
  );
}
