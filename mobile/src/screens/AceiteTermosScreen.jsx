import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { BackHandler, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Botao from "../components/Botao.jsx";
import { ApiError, apiRequest } from "../lib/api.js";
import { cores, espacamentos, raios } from "../lib/theme.js";
import {
  RESUMO_ACEITE,
  SITE_PRODUCAO,
  TEXTO_CAIXA_ACEITE,
  TEXTO_CAIXA_ACEITE_MENOR,
  VERSAO_TERMOS,
  VIGENTE_DESDE,
  dividirNegrito
} from "../../../shared/termos.js";

const DOCUMENTOS = [
  { rota: "/termos", titulo: "Termos de Uso", descricao: "Regras de uso, cursos e pagamentos", icone: "document-text-outline" },
  { rota: "/privacidade", titulo: "Política de Privacidade", descricao: "Quais dados usamos e seus direitos", icone: "shield-checkmark-outline" }
];

function TextoComNegrito({ texto, style }) {
  return (
    <Text style={style}>
      {dividirNegrito(texto).map((pedaco, indice) => (
        <Text key={indice} style={pedaco.negrito ? estilos.negrito : null}>
          {pedaco.texto}
        </Text>
      ))}
    </Text>
  );
}

/* Tela de aceite dos Termos no app (docs/termos, aprovada em 02/12/2026):
   tela inteira logo depois do login (ou do desbloqueio), antes do Inicio,
   quando o servidor diz que o aluno ainda nao aceitou a versao vigente
   (usuario.termosPendentes). Mesmas regras do site: o voltar do Android nao
   pula a tela, "Sair" desconecta, e os dois cartoes abrem /termos e
   /privacidade do site no navegador do celular. */
export default function AceiteTermosScreen({ onAceito, onSair, onSessionExpired }) {
  const [marcado, setMarcado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const assinatura = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => assinatura.remove();
  }, []);

  async function aceitar() {
    if (!marcado || enviando) {
      return;
    }

    setEnviando(true);
    setErro("");

    try {
      const usuario = await apiRequest("/Auth/aceitar-termos", { method: "POST" });
      onAceito(usuario ?? { termosPendentes: false });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErro(err.message || "Não foi possível registrar o aceite agora. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={estilos.container}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text style={estilos.logo}>
          Code<Text style={estilos.logoDestaque}>Ryse</Text>
        </Text>

        <Text accessibilityRole="header" style={estilos.titulo}>
          Termos de Uso e Política de Privacidade
        </Text>
        <Text style={estilos.versao}>
          Versão {VERSAO_TERMOS} · vigente a partir de {VIGENTE_DESDE}
        </Text>
        <Text style={estilos.intro}>Para continuar usando a CodeRyse, leia e aceite os documentos abaixo.</Text>

        {DOCUMENTOS.map((doc) => (
          <TouchableOpacity
            accessibilityHint="Abre no navegador do celular"
            accessibilityLabel={doc.titulo}
            accessibilityRole="link"
            key={doc.rota}
            onPress={() => Linking.openURL(`${SITE_PRODUCAO}${doc.rota}`).catch(() => {})}
            style={estilos.documento}
          >
            <View style={estilos.documentoIcone}>
              <Ionicons color={cores.acento} name={doc.icone} size={18} />
            </View>
            <View style={estilos.documentoTexto}>
              <Text style={estilos.documentoTitulo}>{doc.titulo}</Text>
              <Text style={estilos.documentoDescricao}>{doc.descricao}</Text>
            </View>
            <Ionicons color={cores.textoRotulo} name="open-outline" size={16} />
          </TouchableOpacity>
        ))}

        <View style={estilos.resumo}>
          <Text style={estilos.resumoTitulo}>EM RESUMO</Text>
          {RESUMO_ACEITE.map((item) => (
            <View key={item} style={estilos.resumoItem}>
              <Text style={estilos.resumoMarcador}>●</Text>
              <TextoComNegrito style={estilos.resumoTexto} texto={item} />
            </View>
          ))}
        </View>

        <TouchableOpacity
          accessibilityHint="Marca ou desmarca o aceite"
          accessibilityLabel={`${TEXTO_CAIXA_ACEITE} ${TEXTO_CAIXA_ACEITE_MENOR}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: marcado }}
          onPress={() => setMarcado((atual) => !atual)}
          style={[estilos.caixa, marcado && estilos.caixaMarcada]}
        >
          <View style={[estilos.marca, marcado && estilos.marcaAtiva]}>
            {marcado ? <Ionicons color={cores.texto} name="checkmark" size={14} /> : null}
          </View>
          <View style={estilos.caixaTexto}>
            <Text style={estilos.caixaPrincipal}>{TEXTO_CAIXA_ACEITE}</Text>
            <Text style={estilos.caixaMenor}>{TEXTO_CAIXA_ACEITE_MENOR}</Text>
          </View>
        </TouchableOpacity>

        {erro ? (
          <Text accessibilityLiveRegion="polite" style={estilos.erro}>
            {erro}
          </Text>
        ) : null}

        <View style={estilos.acoes}>
          <Botao carregando={enviando} disabled={!marcado || enviando} onPress={aceitar} variante="primario">
            Aceitar e continuar
          </Botao>
          <Botao disabled={enviando} onPress={onSair} variante="fantasma">
            Sair
          </Botao>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { flexGrow: 1, paddingHorizontal: espacamentos.xl, paddingTop: espacamentos.md, paddingBottom: espacamentos.xxl },
  logo: { color: cores.texto, fontSize: 22, fontWeight: "800" },
  logoDestaque: { color: cores.acento },
  titulo: { color: cores.texto, fontSize: 20, fontWeight: "700", marginTop: 18, lineHeight: 26 },
  versao: { color: cores.textoRotulo, fontSize: 12, marginTop: 4, marginBottom: 14 },
  intro: { color: cores.textoSuave, fontSize: 13, lineHeight: 20, marginBottom: 14 },
  documento: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: cores.fundoCartao,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10
  },
  documentoIcone: {
    width: 34,
    height: 34,
    borderRadius: raios.md,
    backgroundColor: "rgba(123, 47, 247, 0.18)",
    alignItems: "center",
    justifyContent: "center"
  },
  documentoTexto: { flex: 1 },
  documentoTitulo: { color: cores.texto, fontSize: 14, fontWeight: "600" },
  documentoDescricao: { color: cores.textoRotulo, fontSize: 11, marginTop: 2 },
  resumo: {
    backgroundColor: cores.fundoCartao,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 4,
    marginBottom: 12,
    gap: 6
  },
  resumoTitulo: { color: cores.textoRotulo, fontSize: 11, fontWeight: "700", letterSpacing: 0.6, marginBottom: 2 },
  resumoItem: { flexDirection: "row", gap: 8 },
  resumoMarcador: { color: cores.acento, fontSize: 9, marginTop: 4 },
  resumoTexto: { flex: 1, color: cores.textoSuave, fontSize: 12.5, lineHeight: 18 },
  negrito: { color: cores.texto, fontWeight: "700" },
  caixa: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: cores.fundoCartaoAtivo,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.lg,
    paddingVertical: 12,
    paddingHorizontal: 14
  },
  caixaMarcada: { borderColor: "rgba(123, 47, 247, 0.55)" },
  marca: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: cores.textoRotulo,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1
  },
  marcaAtiva: { backgroundColor: cores.destaque, borderColor: cores.destaque },
  caixaTexto: { flex: 1 },
  caixaPrincipal: { color: cores.texto, fontSize: 13, lineHeight: 19 },
  caixaMenor: { color: cores.textoRotulo, fontSize: 11.5, lineHeight: 16, marginTop: 3 },
  erro: { color: cores.erro, fontSize: 13, marginTop: 10 },
  acoes: { marginTop: "auto", paddingTop: espacamentos.lg, gap: 10 }
});
