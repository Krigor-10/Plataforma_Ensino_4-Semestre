/* Apps da CodeRyse para baixar pelo site (docs/historico/baixar-app, aprovado em
   02/12/2026). Os arquivos ficam nas Releases do GitHub do projeto; o link
   ".../releases/latest/download/<arquivo>" sempre entrega o da Release mais
   nova. Para atualizar: crie uma Release nova e suba os dois arquivos com
   EXATAMENTE estes nomes (o GitHub troca espacos por pontos, entao renomeie
   o instalador do Electron antes de subir). Versao e tamanho abaixo sao so o
   texto mostrado: atualize junto. */
const RELEASES = "https://github.com/Krigor-10/Plataforma_Ensino_4-Semestre/releases/latest/download";

export const APP_ANDROID = {
  arquivo: "CodeRyse.apk",
  url: `${RELEASES}/CodeRyse.apk`,
  versao: "1.0",
  tamanho: "80 MB",
  requisito: "Android 8 ou superior"
};

export const APP_WINDOWS = {
  arquivo: "CodeRyse-Academy-Setup.exe",
  url: `${RELEASES}/CodeRyse-Academy-Setup.exe`,
  versao: "1.1.0",
  tamanho: "120 MB",
  requisito: "Windows 10 ou 11"
};

export const ROTA_BAIXAR = "/baixar";

export const PASSOS_ANDROID = [
  "Toque em **Baixar APK** pelo celular (ou aponte a câmera para o QR).",
  "Quando o download terminar, toque no arquivo **CodeRyse.apk**.",
  "Se o Android avisar sobre **apps desconhecidos**, toque em Configurações e permita para o navegador.",
  "Toque em **Instalar** e entre com o mesmo e-mail e senha do site."
];

export const PASSOS_WINDOWS = [
  "Clique em **Baixar instalador** e abra o arquivo baixado.",
  "Se aparecer \"O Windows protegeu o computador\", clique em **Mais informações** e depois em **Executar assim mesmo**.",
  "Ao terminar, o app abre sozinho. Entre com o seu e-mail e senha."
];
