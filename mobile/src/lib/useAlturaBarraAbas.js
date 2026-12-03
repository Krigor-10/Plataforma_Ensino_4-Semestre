import { useSafeAreaInsets } from "react-native-safe-area-context";

// Mesmas medidas do CustomTabBar (AlunoTabsNavigator.jsx) - a barra virou
// flutuante (docs/historico/redesign-mobile/PROMPT-agente-barra-navegacao-quadrado-
// roxo.md, item 1/2), entao as telas das 5 abas precisam reservar esse
// espaco embaixo pra nenhuma lista ficar com o ultimo item escondido atras
// dela. Ponto unico de calculo pra nao cada tela inventar o proprio numero.
export const ALTURA_BARRA_ABAS = 72;
const MARGEM_INFERIOR_BARRA_ABAS = 10;
const RESPIRO_ACIMA_DA_BARRA = 16;

// Botao "?" do Assistente CodeRyse (fase 3 do chatbot, opcao A aprovada em
// 27/11): flutua no canto direito logo acima da barra. As telas ganham esse
// espaco a mais no fim da rolagem, para o ultimo item sempre poder subir
// acima do botao em vez de ficar escondido atras dele.
export const TAMANHO_BOTAO_ASSISTENTE = 52;
const DISTANCIA_BOTAO_ASSISTENTE_DA_BARRA = 12;
const ESPACO_BOTAO_ASSISTENTE = TAMANHO_BOTAO_ASSISTENTE + DISTANCIA_BOTAO_ASSISTENTE_DA_BARRA;

export function useAlturaBarraAbas() {
  const insets = useSafeAreaInsets();
  return insets.bottom + MARGEM_INFERIOR_BARRA_ABAS + ALTURA_BARRA_ABAS + RESPIRO_ACIMA_DA_BARRA + ESPACO_BOTAO_ASSISTENTE;
}

/** Distancia do botao "?" ate o fim da tela: logo acima da barra de abas. */
export function useDistanciaBotaoAssistente() {
  const insets = useSafeAreaInsets();
  return insets.bottom + MARGEM_INFERIOR_BARRA_ABAS + ALTURA_BARRA_ABAS + DISTANCIA_BOTAO_ASSISTENTE_DA_BARRA;
}
