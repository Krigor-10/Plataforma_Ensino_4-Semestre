import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { cores } from "../../lib/theme.js";
import { TAMANHO_BOTAO_ASSISTENTE, useDistanciaBotaoAssistente } from "../../lib/useAlturaBarraAbas.js";

/* Botao "?" do Assistente CodeRyse (docs/chatbot/chat-parte2-aluno-celular.png,
   item 1): canto inferior direito, logo acima da barra de abas, sem cobrir
   os icones dela. Opcao A confirmada pelo usuario em 27/11. */
export default function BotaoAssistente({ onPress }) {
  const distancia = useDistanciaBotaoAssistente();

  return (
    <TouchableOpacity
      accessibilityHint="Abre o chat de ajuda da CodeRyse"
      accessibilityLabel="Assistente CodeRyse"
      accessibilityRole="button"
      onPress={onPress}
      style={[estilos.botao, { bottom: distancia }]}
      testID="botao-assistente"
    >
      <Text style={estilos.interrogacao}>?</Text>
    </TouchableOpacity>
  );
}

const estilos = StyleSheet.create({
  botao: {
    position: "absolute",
    right: 18,
    width: TAMANHO_BOTAO_ASSISTENTE,
    height: TAMANHO_BOTAO_ASSISTENTE,
    borderRadius: TAMANHO_BOTAO_ASSISTENTE / 2,
    backgroundColor: cores.destaque,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: cores.destaque,
    shadowOpacity: 0.55,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8
  },
  interrogacao: { color: cores.texto, fontSize: 24, fontWeight: "800" }
});
