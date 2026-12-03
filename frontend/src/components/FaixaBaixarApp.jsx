import { motion } from "framer-motion";
import { APP_ANDROID, APP_WINDOWS, ROTA_BAIXAR } from "../data/apps.js";
import Botao from "./Botao.jsx";
import LinkBaixarApp from "./LinkBaixarApp.jsx";
import QrBaixarApp from "./QrBaixarApp.jsx";

/* Faixa "Estude tambem pelo celular" da Home, antes do rodape (docs/historico/baixar-app,
   aprovada em 02/12/2026). Os botoes baixam direto da Release do GitHub;
   "Como instalar" leva para /baixar. No celular o QR some (CSS). */
export default function FaixaBaixarApp({ onNavigate, animacao = {} }) {
  return (
    <motion.section aria-labelledby="titulo-baixar-app" className="faixa-baixar-app" {...animacao}>
      <div className="faixa-baixar-app__texto">
        <p className="faixa-baixar-app__etiqueta">Apps da CodeRyse</p>
        <h2 className="faixa-baixar-app__titulo" id="titulo-baixar-app">
          Estude também pelo celular
        </h2>
        <p className="faixa-baixar-app__descricao">
          Continue seus cursos de onde parou e receba o seu certificado no app. Quem prefere o computador
          pode instalar a versão para Windows.
        </p>
        <div className="faixa-baixar-app__botoes">
          <LinkBaixarApp plataforma="android">Baixar para Android</LinkBaixarApp>
          <LinkBaixarApp plataforma="windows" variante="secundario">
            Baixar para Windows
          </LinkBaixarApp>
          <Botao onClick={() => onNavigate(ROTA_BAIXAR)} variante="fantasma">
            Como instalar
          </Botao>
        </div>
        <p className="faixa-baixar-app__meta">
          {APP_ANDROID.requisito} · cerca de {APP_ANDROID.tamanho} · {APP_WINDOWS.requisito} · cerca de {APP_WINDOWS.tamanho}
        </p>
      </div>
      <div className="faixa-baixar-app__qr">
        <QrBaixarApp legenda="Aponte a câmera do celular para baixar" tamanho={132} />
      </div>
    </motion.section>
  );
}
