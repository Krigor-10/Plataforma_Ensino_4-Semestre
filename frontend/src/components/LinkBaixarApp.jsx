import { TbBrandAndroid, TbBrandWindows } from "react-icons/tb";
import { APP_ANDROID, APP_WINDOWS } from "../data/apps.js";

const APPS = {
  android: { app: APP_ANDROID, Icone: TbBrandAndroid },
  windows: { app: APP_WINDOWS, Icone: TbBrandWindows }
};

/* Link com cara de botao que baixa o arquivo da Release mais nova no GitHub
   (docs/historico/baixar-app). E um <a> de verdade: o navegador cuida do download. */
export default function LinkBaixarApp({ plataforma, variante = "primario", children, className = "" }) {
  const { app, Icone } = APPS[plataforma];
  return (
    <a className={`botao botao--${variante} linha-icone-texto link-baixar-app ${className}`.trim()} href={app.url} rel="noopener">
      <Icone aria-hidden="true" size={18} />
      {children}
    </a>
  );
}
