import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { useAssistente } from "./AssistenteContexto.jsx";
import { cores, tipografia } from "../../lib/theme.js";

/* Link "Por quê? Pergunte ao assistente" nas situacoes em que o aluno trava
   (avaliacao bloqueada, certificado com pendencia, pagamento pendente) -
   abre o chat ja enviando a pergunta, igual ao web (AtalhoAssistente.jsx). */
export default function AtalhoAssistente({ pergunta }) {
  const assistente = useAssistente();
  if (!assistente) {
    return null;
  }

  return (
    <TouchableOpacity
      accessibilityHint="Abre o Assistente CodeRyse já com a pergunta"
      accessibilityLabel={`Por quê? Pergunte ao assistente: ${pergunta}`}
      accessibilityRole="button"
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      onPress={() => assistente.perguntar(pergunta)}
      style={estilos.atalho}
    >
      <Text style={estilos.texto}>
        Por quê? <Text style={estilos.destaque}>Pergunte ao assistente</Text>
      </Text>
    </TouchableOpacity>
  );
}

const estilos = StyleSheet.create({
  atalho: { alignSelf: "flex-start", paddingVertical: 4, minHeight: 32, justifyContent: "center" },
  texto: { color: cores.textoSuave, fontSize: tipografia.rotulo },
  destaque: { color: cores.destaque, fontWeight: "700" }
});
