import { TbCreditCard, TbX } from "react-icons/tb";
import { MdPersonAdd } from "react-icons/md";
import Botao from "./Botao.jsx";
import Modal from "./Modal.jsx";
import { formatMoney } from "../lib/format.js";

/* Detalhe do curso nas paginas publicas (Home e /cursos), extraido de
   PublicHome.jsx para as duas usarem o mesmo (docs/historico/home-publica). */
export default function ModalCursoPublico({ curso, onComprar, onFechar }) {
  if (!curso) {
    return null;
  }

  return (
    <Modal
      titulo={curso.titulo}
      onFechar={onFechar}
      rodape={
        <footer className="modal-rodape">
          <Botao variante="fantasma" onClick={onFechar} className="linha-icone-texto" style={{ marginRight: "auto" }}>
            <TbX size={15} aria-hidden="true" /> Fechar
          </Botao>
          <Botao variante="primario" onClick={() => onComprar(curso)} className="linha-icone-texto">
            {curso.ehGratuito ? (
              <>
                <MdPersonAdd size={18} aria-hidden="true" /> Começar grátis
              </>
            ) : (
              <>
                <TbCreditCard size={18} aria-hidden="true" /> Comprar · {formatMoney(curso.preco)}
              </>
            )}
          </Botao>
        </footer>
      }
    >
      <dl className="lista-detalhes">
        <div className="lista-detalhes__item">
          <dt>Investimento</dt>
          <dd>{curso.ehGratuito ? "Grátis" : formatMoney(curso.preco)}</dd>
        </div>
        <div className="lista-detalhes__item">
          <dt>Descrição</dt>
          <dd>{curso.descricao}</dd>
        </div>
      </dl>
    </Modal>
  );
}
