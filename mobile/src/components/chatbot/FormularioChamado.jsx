import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Botao from "../Botao.jsx";
import { apiRequest, ApiError } from "../../lib/api.js";
import { abrirChamado, LIMITE_CARACTERES_CHAMADO } from "../../lib/chatbot.js";
import { cores, espacamentos, raios, tipografia } from "../../lib/theme.js";

/* "Falar com o suporte" (rodape da aba Conversa) - mesmo formulario do web
   (frontend/src/components/chatbot/FormularioChamado.jsx). */
export default function FormularioChamado({ contexto, conversaId, onCancelar, onCriado, onSessionExpired, textoInicial = "" }) {
  const cursoId = contexto?.cursoId || null;
  const [texto, setTexto] = useState(textoInicial);
  const [cursoTitulo, setCursoTitulo] = useState(contexto?.cursoTitulo || null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!cursoId || cursoTitulo) {
      return undefined;
    }
    let ativo = true;
    apiRequest(`/Cursos/${cursoId}`)
      .then((curso) => {
        if (ativo) {
          setCursoTitulo(curso?.titulo || null);
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [cursoId, cursoTitulo]);

  async function enviar() {
    const textoLimpo = texto.trim();
    if (!textoLimpo || enviando) {
      return;
    }
    setErro("");
    setEnviando(true);
    try {
      const chamado = await abrirChamado({ texto: textoLimpo, cursoId, conversaId });
      onCriado(chamado);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErro("Não foi possível abrir o chamado agora. Tente de novo em alguns instantes.");
      setEnviando(false);
    }
  }

  const restam = LIMITE_CARACTERES_CHAMADO - texto.length;

  return (
    <View style={estilos.container}>
      <Text style={estilos.intro}>Conte para a nossa equipe o que está acontecendo. A resposta chega em até 2 dias úteis.</Text>
      {cursoId ? (
        <Text style={estilos.curso}>
          <Text style={estilos.cursoRotulo}>Curso: </Text>
          {cursoTitulo || "Carregando..."}
        </Text>
      ) : null}
      <Text style={estilos.rotulo}>Descreva sua dúvida ou problema</Text>
      <TextInput
        accessibilityHint="Texto que a equipe de suporte vai receber"
        accessibilityLabel="Descreva sua dúvida ou problema"
        editable={!enviando}
        maxLength={LIMITE_CARACTERES_CHAMADO}
        multiline
        onChangeText={setTexto}
        placeholderTextColor={cores.textoRotulo}
        style={estilos.campo}
        textAlignVertical="top"
        value={texto}
      />
      {restam <= 50 ? <Text style={estilos.contador}>{restam}</Text> : null}
      {erro ? (
        <Text accessibilityRole="alert" style={estilos.erro}>
          {erro}
        </Text>
      ) : null}
      <View style={estilos.acoes}>
        <Botao disabled={enviando} onPress={onCancelar} style={estilos.botao} variante="secundario">
          Voltar
        </Botao>
        <Botao carregando={enviando} disabled={enviando || !texto.trim()} onPress={enviar} style={estilos.botao} variante="primario">
          Abrir chamado
        </Botao>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { padding: espacamentos.xl, gap: espacamentos.md },
  intro: { color: cores.textoSuave, fontSize: tipografia.corpo, lineHeight: 20 },
  curso: { color: cores.texto, fontSize: tipografia.corpo },
  cursoRotulo: { fontWeight: "700" },
  rotulo: { color: cores.textoRotulo, fontSize: tipografia.rotulo, fontWeight: "600" },
  campo: {
    minHeight: 140,
    backgroundColor: cores.fundoCartao,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.md,
    color: cores.texto,
    fontSize: tipografia.corpo,
    padding: espacamentos.md
  },
  contador: { color: cores.aviso, fontSize: tipografia.legenda, alignSelf: "flex-end" },
  erro: { color: cores.erro, fontSize: tipografia.corpo },
  acoes: { flexDirection: "row", gap: espacamentos.sm },
  botao: { flex: 1 }
});
