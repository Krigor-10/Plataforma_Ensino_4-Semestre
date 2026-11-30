import { TbCheck, TbListCheck, TbLock } from "react-icons/tb";
import MenuAcoes from "./MenuAcoes.jsx";
import NumeroModulo from "./NumeroModulo.jsx";

/* Painel do modulo aberto (Professor/Coordenador/Admin), docs/
   TelaConteudosProfessor/PROMPT-agente-tela-modulo-lista-e-janela.md, item 1
   + PROMPT-agente-tela-modulo-hierarquia-curso-kpis.md, item 3 - cabecalho
   discreto (quadradinho com o numero do modulo + rotulo "Módulo NN" em cima
   do titulo, que fica menor que o cartao do curso acima) e linhas grandes
   (uma por conteudo/quiz, na ordem de hoje). Clicar na linha inteira abre
   JanelaPreviaItem.jsx (quem chama decide o que "abrir" significa, via
   `linha.onAbrir`) - este componente e so a casca visual + selecao em lote,
   igual RoteiroModulo.jsx fazia antes (que ele substitui, junto com
   MiniaturaPasso.jsx). Cada `linha` ja vem pronta de quem chama
   (TelaModuloGestaoProfessor.jsx/TelaModuloGestao.jsx), com o icone/selo/menu
   que cada perfil usa - mesmo padrao de renderFechado/renderAberto que
   RoteiroModulo usava, só que achatado num objeto (sem estado aberto/fechado
   aqui: quem abre e a janela, nao o proprio painel).

   Reaproveitado tambem pelo Aluno (docs/TelaConteudosAlunos/PROMPT-agente-
   trilha-aluno-modulo-em-tela-propria.md), que usa 3 campos opcionais por
   `linha` que Professor/Coordenador nunca preenchem: `bloqueado` (cadeado,
   opacidade reduzida, linha inerte - bloqueio por ordem, igual o acordeao
   de antes fazia), `acao` (um no React no lugar do menu ⋮ - o botao "Iniciar
   quiz"/"Continuar"/"Ver revisao" do quiz) e `destaque` (realce temporario
   na linha, usado pelo botao "Continuar: {proximo item}" do cartao do
   curso ao levar o aluno direto pro quiz em questao), alem de `proximoPasso`
   (aro fixo no primeiro item liberado e ainda nao feito).

   `vinculadoA: { id, titulo }` (os 3 perfis, docs/TelaConteudosAlunos/
   PROMPT-agente-quiz-vinculado-ordem-estrita.md, item 3) marca o quiz
   vinculado a um conteudo: a linha fica recuada, com um conector em "L"
   saindo do conteudo de cima, icone menor e "↳ Quiz sobre {conteudo}" no
   comeco da linha de dados. Quiz solto vem sem `vinculadoA` e nao muda. */
function rotuloAcessivelLinha(linha) {
  if (linha.vinculadoA) {
    return `Quiz sobre ${linha.vinculadoA.titulo}: ${linha.tituloReal}`;
  }
  return linha.bloqueado ? undefined : `Ver ${linha.tituloReal}`;
}

// Pendencia de 28/11 (print docs/pendencias/2026-11-28-quiz-vinculado-
// conector.png): com 2+ quizzes vinculados ao mesmo conteudo, o "L" de cada
// um parava no meio da linha e o seguinte so comecava na borda de baixo -
// ficava um buraco. Quem tem outro quiz do mesmo conteudo logo abaixo ganha
// --vinculado-continua: o traco segue ate o proximo (um traco so).
function classesItem(linha, proxima) {
  const continuaVinculo = Boolean(linha.vinculadoA && proxima?.vinculadoA && proxima.vinculadoA.id === linha.vinculadoA.id);

  return [
    "painel-itens-modulo__item",
    linha.destaque ? "painel-itens-modulo__item--destaque" : "",
    linha.proximoPasso ? "painel-itens-modulo__item--proximo-passo" : "",
    linha.vinculadoA ? "painel-itens-modulo__item--vinculado" : "",
    continuaVinculo ? "painel-itens-modulo__item--vinculado-continua" : ""
  ]
    .filter(Boolean)
    .join(" ");
}
export default function PainelItensModulo({
  barraSelecao,
  itensSelecionados,
  linhas,
  mensagemVazia,
  modoSelecao,
  moduloIndice,
  moduloTitulo,
  moduloVazio,
  mostrarSelecionar,
  onEntrarSelecao,
  onSelecionarItem,
  resumoModulo,
  resumoPartes,
  totalItens,
  totalRascunhosModulo
}) {
  return (
    <div className="painel-itens-modulo">
      <header className="painel-itens-modulo__cabecalho">
        <NumeroModulo indice={moduloIndice} />
        <div className="painel-itens-modulo__cabecalho-texto">
          <span className="painel-itens-modulo__rotulo-modulo">Módulo {String(moduloIndice + 1).padStart(2, "0")}</span>
          <h2 className="painel-itens-modulo__titulo">
            {moduloTitulo}
            {resumoPartes ? null : <span className="painel-itens-modulo__resumo-inline"> · {resumoModulo}</span>}
            {!resumoPartes && totalRascunhosModulo > 0 ? (
              <span className="painel-itens-modulo__rascunhos-inline"> · {totalRascunhosModulo} rascunho{totalRascunhosModulo === 1 ? "" : "s"}</span>
            ) : null}
          </h2>
        </div>
        {/* Quantidades a direita do cabecalho, com icone e separador (pedido
            de 28/11) - cada tela monta as suas partes (conteudos, quizzes,
            concluidos/rascunhos). Sem `resumoPartes`, fica o texto inline. */}
        {resumoPartes ? (
          <div className="painel-itens-modulo__resumo">
            {resumoPartes.map((parte, indice) => (
              <span className="painel-itens-modulo__resumo-grupo" key={parte.chave}>
                {indice > 0 ? <span aria-hidden="true" className="painel-itens-modulo__resumo-sep" /> : null}
                <span className={`painel-itens-modulo__resumo-parte${parte.tom ? ` painel-itens-modulo__resumo-parte--${parte.tom}` : ""}`}>
                  {parte.icone} {parte.texto}
                </span>
              </span>
            ))}
          </div>
        ) : null}
        <span className="painel-itens-modulo__pilula">{totalItens} {totalItens === 1 ? "item" : "itens"}</span>
        {mostrarSelecionar && !moduloVazio ? (
          <button className="painel-itens-modulo__selecionar" onClick={onEntrarSelecao} type="button">
            <TbListCheck aria-hidden="true" size={15} /> Selecionar
          </button>
        ) : null}
      </header>

      {barraSelecao}

      {moduloVazio ? (
        <div className="painel-itens-modulo__vazio">
          <p className="texto-vazio" role="status">
            {mensagemVazia}
          </p>
        </div>
      ) : (
        <ul className="painel-itens-modulo__lista">
          {linhas.map((linha, indice) => {
            const selecionado = itensSelecionados?.has(linha.id);
            const indisponivel = modoSelecao ? false : Boolean(linha.bloqueado);
            return (
              <li className={classesItem(linha, linhas[indice + 1])} id={linha.ancoraId} key={linha.id}>
                {linha.vinculadoA ? <span aria-hidden="true" className="painel-itens-modulo__conector-vinculo" /> : null}
                <div
                  aria-label={rotuloAcessivelLinha(linha)}
                  className={`painel-itens-modulo__linha${linha.bloqueado ? " painel-itens-modulo__linha--bloqueada" : ""}`}
                  onClick={indisponivel ? undefined : () => (modoSelecao ? onSelecionarItem(linha.id) : linha.onAbrir())}
                  onKeyDown={
                    indisponivel
                      ? undefined
                      : (evento) => {
                          if (evento.target !== evento.currentTarget || (evento.key !== "Enter" && evento.key !== " ")) {
                            return;
                          }
                          evento.preventDefault();
                          modoSelecao ? onSelecionarItem(linha.id) : linha.onAbrir();
                        }
                  }
                  role={indisponivel ? undefined : "button"}
                  tabIndex={indisponivel ? undefined : 0}
                >
                  {modoSelecao ? (
                    <span className="atividades-curso__checkbox-alvo" onClick={(evento) => evento.stopPropagation()}>
                      <input
                        aria-label={`Selecionar ${linha.tituloReal}`}
                        checked={Boolean(selecionado)}
                        className="tabela-checkbox"
                        onChange={() => onSelecionarItem(linha.id)}
                        type="checkbox"
                      />
                    </span>
                  ) : null}

                  <span
                    className={`painel-itens-modulo__icone painel-itens-modulo__icone--${linha.bloqueado ? "bloqueado" : linha.corIcone}`}
                    aria-hidden="true"
                  >
                    {linha.bloqueado ? <TbLock size="1.3rem" /> : linha.iconeTipo}
                    {/* Check verde no canto (pedido de 28/11): com a cor do icone
                        agora dizendo o TIPO, o estado concluido/publicado
                        continua visivel a primeira vista. */}
                    {linha.marcaOk && !linha.bloqueado ? (
                      <span className="painel-itens-modulo__icone-ok">
                        <TbCheck size="0.7rem" strokeWidth={3.5} />
                      </span>
                    ) : null}
                  </span>

                  <div className="painel-itens-modulo__texto">
                    <strong className="painel-itens-modulo__item-titulo" title={linha.tituloReal}>
                      {linha.tituloExibicao}
                    </strong>
                    {linha.descricao ? <span className="painel-itens-modulo__item-descricao">{linha.descricao}</span> : null}
                    <span className="painel-itens-modulo__item-dados">
                      {linha.vinculadoA ? (
                        <>
                          <span className="painel-itens-modulo__item-dados-parte painel-itens-modulo__vinculo-texto">
                            <span aria-hidden="true">↳</span> Quiz sobre {linha.vinculadoA.titulo}
                          </span>
                          <span aria-hidden="true" className="painel-itens-modulo__vinculo-separador">
                            ·
                          </span>
                        </>
                      ) : null}
                      {linha.dadosLinha}
                    </span>
                  </div>

                  <div className="painel-itens-modulo__direita" onClick={(evento) => evento.stopPropagation()}>
                    {linha.acao ? linha.acao : linha.menuItens ? <MenuAcoes itens={linha.menuItens} rotulo={`Opções de ${linha.tituloReal}`} /> : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
