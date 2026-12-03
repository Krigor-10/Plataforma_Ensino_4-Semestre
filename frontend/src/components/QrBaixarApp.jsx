import { CAMINHO_QR, TAMANHO_QR } from "../data/qrBaixarApp.js";

/* QR que abre /baixar no celular (docs/historico/baixar-app). Fundo branco fixo para
   a camera ler bem tambem no tema escuro. */
export default function QrBaixarApp({ tamanho = 120, legenda = "Aponte a câmera do celular" }) {
  return (
    <figure className="qr-baixar-app">
      <svg
        aria-label="QR code para abrir a página de download no celular"
        height={tamanho}
        role="img"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${TAMANHO_QR} ${TAMANHO_QR}`}
        width={tamanho}
      >
        <rect fill="#fff" height="100%" width="100%" />
        <path d={CAMINHO_QR} fill="#0b0b14" />
      </svg>
      {legenda ? <figcaption className="qr-baixar-app__legenda">{legenda}</figcaption> : null}
    </figure>
  );
}
