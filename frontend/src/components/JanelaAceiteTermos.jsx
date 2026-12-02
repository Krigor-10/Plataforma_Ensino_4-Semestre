import { useState } from "react";
import { TbExternalLink, TbFileText, TbShieldCheck } from "react-icons/tb";
import { RESUMO_ACEITE, VERSAO_TERMOS, VIGENTE_DESDE } from "../data/termos.js";
import { useBloqueioScroll } from "../hooks/useBloqueioScroll.js";
import { useFocusTrap } from "../hooks/useFocusTrap.js";
import { ApiError, apiRequest } from "../lib/api.js";
import Botao from "./Botao.jsx";
import CaixaAceiteTermos from "./CaixaAceiteTermos.jsx";
import { InlineMessage } from "./Primitives.jsx";
import TextoComNegrito from "./TextoComNegrito.jsx";

const DOCUMENTOS = [
  { rota: "/termos", titulo: "Termos de Uso", descricao: "Regras de uso, cursos e pagamentos", Icone: TbFileText },
  { rota: "/privacidade", titulo: "Política de Privacidade", descricao: "Quais dados usamos e seus direitos", Icone: TbShieldCheck }
];

/* Janela obrigatoria do primeiro acesso (docs/termos, aprovada em 02/12/2026):
   abre ao entrar, para todos os perfis, quando o servidor diz que a pessoa
   ainda nao aceitou a versao vigente (usuario.termosPendentes). Sem X e sem
   Esc: so fecha com "Aceitar e continuar" (POST /Auth/aceitar-termos); "Sair"
   encerra a sessao. Se o servidor falhar ao gravar, a janela fica aberta com
   o erro e a pessoa tenta de novo (nao trava o login). */
export default function JanelaAceiteTermos({ onAceito, onSair, onSessionExpired }) {
  const refJanela = useFocusTrap();
  useBloqueioScroll(true);

  const [marcado, setMarcado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function aceitar() {
    if (!marcado || enviando) {
      return;
    }

    setEnviando(true);
    setErro("");

    try {
      const usuario = await apiRequest("/Auth/aceitar-termos", { method: "POST" });
      onAceito(usuario ?? { termosPendentes: false });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErro(err.message || "Não foi possível registrar o aceite agora. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <div aria-describedby="janela-aceite-termos-intro" aria-labelledby="janela-aceite-termos-titulo" aria-modal="true" className="modal-fundo janela-aceite-termos" role="dialog">
      <article className="modal-caixa janela-aceite-termos__caixa" ref={refJanela}>
        <header className="modal-cabecalho">
          <div className="modal-cabecalho__titulos">
            <h2 className="modal-titulo" id="janela-aceite-termos-titulo">
              Termos de Uso e Política de Privacidade
            </h2>
            <p className="modal-subtitulo">
              Versão {VERSAO_TERMOS} · vigente a partir de {VIGENTE_DESDE}
            </p>
          </div>
        </header>

        <div className="modal-conteudo janela-aceite-termos__conteudo">
          <p className="janela-aceite-termos__intro" id="janela-aceite-termos-intro">
            Para continuar usando a CodeRyse, leia e aceite os documentos abaixo.
          </p>

          <div className="janela-aceite-termos__documentos">
            {DOCUMENTOS.map(({ rota, titulo, descricao, Icone }) => (
              <a className="janela-aceite-termos__documento" href={rota} key={rota} rel="noopener noreferrer" target="_blank">
                <span aria-hidden="true" className="janela-aceite-termos__documento-icone">
                  <Icone size={18} />
                </span>
                <span className="janela-aceite-termos__documento-texto">
                  {titulo}
                  <small>{descricao}</small>
                </span>
                <TbExternalLink aria-hidden="true" className="janela-aceite-termos__documento-seta" size={16} />
                <span className="visualmente-oculto"> (abre em outra aba)</span>
              </a>
            ))}
          </div>

          <section aria-labelledby="janela-aceite-termos-resumo" className="janela-aceite-termos__resumo">
            <p className="janela-aceite-termos__resumo-titulo" id="janela-aceite-termos-resumo">
              Em resumo
            </p>
            <ul>
              {RESUMO_ACEITE.map((item) => (
                <li key={item}>
                  <TextoComNegrito texto={item} />
                </li>
              ))}
            </ul>
          </section>

          <CaixaAceiteTermos comLinks={false} id="janela-aceite-termos-caixa" marcado={marcado} onAlterar={setMarcado} />

          {erro ? <InlineMessage tone="error">{erro}</InlineMessage> : null}
        </div>

        <footer className="modal-rodape">
          <Botao disabled={enviando} onClick={onSair} variante="secundario">
            Sair
          </Botao>
          <Botao disabled={!marcado || enviando} onClick={aceitar} variante="primario">
            {enviando ? "Registrando..." : "Aceitar e continuar"}
          </Botao>
        </footer>
      </article>
    </div>
  );
}
