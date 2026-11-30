import { TbArrowLeft } from "react-icons/tb";

/* Botao "Voltar" no topo das telas de detalhe (curso, modulo, avaliacoes,
 * progresso...), sempre DENTRO da coluna e na mesma linha da trilha
 * (`caminho`, ex.: "Cursos › Curso X › Modulo 1"). Pendencias 11/12 de
 * 30/11: antes, em telas largas, o CSS tirava o botao do fluxo e o levava
 * pra margem esquerda (position:absolute) - com o menu lateral recolhido
 * ou a coluna mais larga (tela do modulo) ele ia pra baixo da barra lateral
 * ou sumia, e a posicao mudava de uma tela pra outra. Agora o texto visivel
 * e sempre so "Voltar"; o destino completo fica no aria-label/title.
 */
export default function BotaoVoltar({ caminho, destino, onClick }) {
  const rotulo = `Voltar para ${destino}`;

  return (
    <nav aria-label={`Navegação de ${destino}`} className="atividades-curso__navegacao">
      <button
        aria-label={rotulo}
        className="atividades-curso__voltar"
        onClick={onClick}
        title={rotulo}
        type="button"
      >
        <TbArrowLeft aria-hidden="true" size={20} />
        <span aria-hidden="true" className="atividades-curso__voltar-texto-curto">Voltar</span>
      </button>
      {caminho ? <span className="atividades-curso__caminho">{caminho}</span> : null}
    </nav>
  );
}
