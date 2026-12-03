import { TbBrandAndroid, TbBrandWindows } from "react-icons/tb";
import GlobalHeader from "../components/GlobalHeader.jsx";
import LinkBaixarApp from "../components/LinkBaixarApp.jsx";
import QrBaixarApp from "../components/QrBaixarApp.jsx";
import RodapePublico from "../components/RodapePublico.jsx";
import TextoComNegrito from "../components/TextoComNegrito.jsx";
import { APP_ANDROID, APP_WINDOWS, PASSOS_ANDROID, PASSOS_WINDOWS } from "../data/apps.js";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

function Passos({ titulo, passos, dica }) {
  return (
    <section aria-label={titulo} className="pagina-baixar__passos">
      <h2>{titulo}</h2>
      <ol>
        {passos.map((passo) => (
          <li key={passo}>
            <span>
              <TextoComNegrito texto={passo} />
            </span>
          </li>
        ))}
      </ol>
      <p className="pagina-baixar__dica">{dica}</p>
    </section>
  );
}

/* Pagina publica /baixar (docs/historico/baixar-app, aprovada em 02/12/2026): app
   Android (APK) e app para Windows, com o passo a passo dos avisos de
   instalacao. Aberta sem login; a Home, o rodape e a barra lateral do aluno
   trazem para ca. */
export default function PaginaBaixarApp({ hasSession, isDemoMode, onNavigate }) {
  useDocumentTitle("Baixar o app | CodeRyse Academy");

  function irParaInicio(evento) {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey || evento.button !== 0) {
      return;
    }
    evento.preventDefault();
    onNavigate("/");
  }

  return (
    <div>
      <a href="#conteudo-principal" className="pular-para-conteudo">
        Pular para o conteúdo
      </a>

      <GlobalHeader hasSession={hasSession} isDemoMode={isDemoMode} onNavigate={onNavigate} />

      <main id="conteudo-principal" className="pagina-baixar">
        <nav aria-label="Trilha" className="pagina-legal__trilha">
          <a href="/" onClick={irParaInicio}>
            Início
          </a>
          <span aria-hidden="true"> › </span>
          <span aria-current="page">Baixar o app</span>
        </nav>

        <h1 className="pagina-baixar__titulo">Baixe o app da CodeRyse</h1>
        <p className="pagina-baixar__subtitulo">
          Use a mesma conta do site. Seu progresso, certificados e chamados aparecem em todos os lugares.
        </p>

        <div className="pagina-baixar__grade">
          <article aria-labelledby="baixar-android" className="cartao-app">
            <div className="cartao-app__topo">
              <span aria-hidden="true" className="cartao-app__icone">
                <TbBrandAndroid size={26} />
              </span>
              <div>
                <h2 className="cartao-app__titulo" id="baixar-android">
                  App para Android
                </h2>
                <p className="cartao-app__meta">
                  Versão {APP_ANDROID.versao} · cerca de {APP_ANDROID.tamanho} · {APP_ANDROID.requisito}
                </p>
              </div>
            </div>
            <p className="cartao-app__texto">
              Cursos, quizzes, avaliações e certificados no celular, com o mesmo progresso do site.
            </p>
            <div className="cartao-app__acao">
              <div className="cartao-app__botao">
                <LinkBaixarApp plataforma="android">Baixar APK</LinkBaixarApp>
                <small>Arquivo oficial publicado no GitHub da CodeRyse</small>
              </div>
              <QrBaixarApp legenda="Abra no celular" tamanho={96} />
            </div>
          </article>

          <article aria-labelledby="baixar-windows" className="cartao-app">
            <div className="cartao-app__topo">
              <span aria-hidden="true" className="cartao-app__icone">
                <TbBrandWindows size={26} />
              </span>
              <div>
                <h2 className="cartao-app__titulo" id="baixar-windows">
                  App para Windows
                </h2>
                <p className="cartao-app__meta">
                  Versão {APP_WINDOWS.versao} · cerca de {APP_WINDOWS.tamanho} · {APP_WINDOWS.requisito}
                </p>
              </div>
            </div>
            <p className="cartao-app__texto">
              A plataforma numa janela própria, com atalho na área de trabalho e no menu Iniciar. Abre direto no seu painel.
            </p>
            <div className="cartao-app__acao">
              <div className="cartao-app__botao">
                <LinkBaixarApp plataforma="windows">Baixar instalador</LinkBaixarApp>
                <small>Arquivo oficial publicado no GitHub da CodeRyse</small>
              </div>
            </div>
          </article>
        </div>

        <div className="pagina-baixar__grade" id="como-instalar">
          <Passos
            dica="O app ainda não está na Play Store, por isso o Android pede essa permissão uma vez."
            passos={PASSOS_ANDROID}
            titulo="Como instalar no Android"
          />
          <Passos
            dica="O aviso aparece porque o instalador não tem assinatura digital paga; o arquivo é o mesmo publicado pela equipe."
            passos={PASSOS_WINDOWS}
            titulo="Como instalar no Windows"
          />
        </div>
      </main>

      <RodapePublico onNavigate={onNavigate} />
    </div>
  );
}
