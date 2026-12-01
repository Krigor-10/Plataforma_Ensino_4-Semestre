import { TbArrowBackUp, TbLockOpen } from "react-icons/tb";
import { rotuloAvisoCoordenador } from "../lib/situacaoCurso.js";

/* Aviso dentro do curso do professor (auditoria de 01/12, item 6): o
   coordenador devolveu ou reabriu o curso e pediu ajustes. Some sozinho
   quando o professor conclui de novo (quem chama so mostra com o curso em
   Em andamento). O historico completo fica no botao "Avaliacoes". */
export default function AvisoCursoDevolvido({ momento, motivo, perfilAutor }) {
  const quem = perfilAutor === "Admin" ? "O Admin" : "O coordenador";
  const reaberto = momento === "Reabertura";
  const Icone = reaberto ? TbLockOpen : TbArrowBackUp;

  return (
    <div className="aviso-curso-devolvido" role="status">
      <Icone aria-hidden="true" className="aviso-curso-devolvido__icone" size={20} />
      <div className="aviso-curso-devolvido__texto">
        <strong>{rotuloAvisoCoordenador(momento, perfilAutor).toUpperCase()}</strong>
        <span>
          {quem} {reaberto ? "reabriu" : "devolveu"} este curso e solicitou ajustes antes da aprovação final. Consulte o
          feedback em "Avaliações" para identificar as alterações necessárias e conclua de novo quando terminar.
        </span>
        {motivo ? (
          <span className="aviso-curso-devolvido__motivo">
            <strong>Motivo:</strong> {motivo}
          </span>
        ) : null}
      </div>
    </div>
  );
}
