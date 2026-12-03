import { TbBrandAndroid, TbBrandWindows } from "react-icons/tb";
import { APP_ANDROID, APP_WINDOWS, ROTA_BAIXAR } from "../data/apps.js";
import Botao from "./Botao.jsx";
import LinkBaixarApp from "./LinkBaixarApp.jsx";
import Modal from "./Modal.jsx";
import QrBaixarApp from "./QrBaixarApp.jsx";

/* Janela "Baixar o app" aberta pelo item da barra lateral do aluno
   (docs/historico/baixar-app, aprovada em 02/12/2026): escolher entre celular Android
   (QR + APK) e computador Windows (instalador). Fecha no X, em Fechar ou Esc;
   "Como instalar" leva para a pagina /baixar. */
export default function JanelaBaixarApp({ onFechar, onNavigate }) {
  function comoInstalar(evento) {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0) {
      return;
    }
    evento.preventDefault();
    onFechar();
    onNavigate(ROTA_BAIXAR);
  }

  return (
    <Modal
      className="janela-baixar-app"
      onFechar={onFechar}
      rodape={
        <footer className="modal-rodape janela-baixar-app__rodape">
          <a className="janela-baixar-app__como" href={ROTA_BAIXAR} onClick={comoInstalar}>
            Como instalar
          </a>
          <Botao onClick={onFechar} variante="fantasma">
            Fechar
          </Botao>
        </footer>
      }
      subtitulo="Use o mesmo e-mail e senha do site. Seu progresso aparece nos dois."
      titulo="Baixar o app da CodeRyse"
    >
      <div className="janela-baixar-app__opcoes">
        <section aria-labelledby="janela-app-android" className="janela-baixar-app__opcao janela-baixar-app__opcao--destaque">
          <div className="janela-baixar-app__topo">
            <span aria-hidden="true" className="cartao-app__icone janela-baixar-app__icone">
              <TbBrandAndroid size={22} />
            </span>
            <div>
              <h3 id="janela-app-android">Celular Android</h3>
              <small>
                {APP_ANDROID.requisito} · {APP_ANDROID.tamanho}
              </small>
            </div>
          </div>
          <QrBaixarApp tamanho={104} />
          <LinkBaixarApp plataforma="android">Baixar APK</LinkBaixarApp>
        </section>

        <section aria-labelledby="janela-app-windows" className="janela-baixar-app__opcao">
          <div className="janela-baixar-app__topo">
            <span aria-hidden="true" className="cartao-app__icone janela-baixar-app__icone">
              <TbBrandWindows size={22} />
            </span>
            <div>
              <h3 id="janela-app-windows">Computador Windows</h3>
              <small>
                {APP_WINDOWS.requisito} · {APP_WINDOWS.tamanho}
              </small>
            </div>
          </div>
          <p>A plataforma numa janela própria, com atalho na área de trabalho. Abre direto no seu painel.</p>
          <LinkBaixarApp className="janela-baixar-app__fim" plataforma="windows" variante="secundario">
            Baixar instalador
          </LinkBaixarApp>
        </section>
      </div>
    </Modal>
  );
}
