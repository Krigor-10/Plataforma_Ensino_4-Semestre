import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import EstadoVazio from "../../components/EstadoVazio.jsx";
import { useAssistente } from "../../components/chatbot/AssistenteContexto.jsx";
import { apiRequest, ApiError } from "../../lib/api.js";
import { extrairChamadoDoLink } from "../../lib/chatbot.js";
import { formatDate } from "../../lib/format.js";
import { cores, espacamentos, raios, tipografia } from "../../lib/theme.js";

const ICONE_TIPO = {
  MatriculaAprovada: "checkmark-circle",
  MatriculaRejeitada: "close-circle",
  AvaliacaoCorrigida: "clipboard",
  ConteudoPublicado: "book",
  AvaliacaoPublicada: "clipboard",
  CursoEncerrado: "flag",
  PagamentoConfirmado: "card",
  CertificadoEmitido: "ribbon",
  ChamadoNovo: "chatbubbles",
  ChamadoNovaMensagem: "chatbubbles"
};

export default function NotificacoesScreen({ onNotificacoesAtualizadas, onSessionExpired }) {
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const assistente = useAssistente();

  useEffect(() => {
    let ativo = true;

    apiRequest("/Notificacoes")
      .then((resposta) => {
        if (ativo) {
          setNotificacoes(resposta || []);
        }
      })
      .catch((err) => {
        if (!ativo) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }
        setErro(err.message || "Não foi possível carregar suas notificações agora.");
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const naoLidas = notificacoes.filter((item) => !item.lida).length;

  // Notificacao de chamado (Link "/chamados/{id}") abre o chamado no
  // Assistente CodeRyse, como no web (fase 3 do chatbot).
  function tocarNotificacao(notificacao) {
    const chamadoId = extrairChamadoDoLink(notificacao.link);
    if (chamadoId && assistente) {
      assistente.abrirChamado(chamadoId);
    }
    marcarComoLida(notificacao);
  }

  async function marcarComoLida(notificacao) {
    if (notificacao.lida) {
      return;
    }

    setNotificacoes((atuais) => atuais.map((item) => (item.id === notificacao.id ? { ...item, lida: true } : item)));
    onNotificacoesAtualizadas?.();

    try {
      await apiRequest(`/Notificacoes/${notificacao.id}/lida`, { method: "PUT" });
    } catch {
      // ignora falha silenciosamente; proxima abertura da tela resincroniza
    }
  }

  async function marcarTodasComoLidas() {
    setNotificacoes((atuais) => atuais.map((item) => ({ ...item, lida: true })));
    onNotificacoesAtualizadas?.();

    try {
      await apiRequest("/Notificacoes/lidas", { method: "PUT" });
    } catch {
      // ignora falha silenciosamente; proxima abertura da tela resincroniza
    }
  }

  return (
    <View style={estilos.container}>
      {naoLidas > 0 ? (
        <View style={estilos.cabecalho}>
          <TouchableOpacity accessibilityRole="button" onPress={marcarTodasComoLidas} style={estilos.marcarTodas}>
            <Ionicons color={cores.textoSuave} name="checkmark-done-outline" size={14} />
            <Text style={estilos.marcarTodasTexto}>Marcar todas como lidas</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {carregando ? (
        <ActivityIndicator color={cores.destaque} style={{ marginTop: 40 }} />
      ) : erro ? (
        <Text style={estilos.erro}>{erro}</Text>
      ) : notificacoes.length === 0 ? (
        <EstadoVazio icone="notifications-outline" mensagem="Nenhuma notificação por aqui." />
      ) : (
        <FlatList
          contentContainerStyle={estilos.corpo}
          data={notificacoes}
          keyExtractor={(notificacao) => String(notificacao.id)}
          renderItem={({ item: notificacao }) => <ItemNotificacao notificacao={notificacao} onPress={() => tocarNotificacao(notificacao)} />}
        />
      )}
    </View>
  );
}

function ItemNotificacao({ notificacao, onPress }) {
  return (
    <TouchableOpacity
      accessibilityHint="Marca a notificação como lida e, se for de chamado, abre o chamado"
      accessibilityLabel={`${notificacao.lida ? "Notificação lida" : "Notificação nova"}: ${notificacao.titulo}. ${notificacao.mensagem}`}
      accessibilityRole="button"
      onPress={onPress}
      style={[estilos.cartao, !notificacao.lida ? estilos.cartaoNaoLido : null]}
    >
      <View style={estilos.iconeCirculo}>
        <Ionicons color={cores.destaque} name={ICONE_TIPO[notificacao.tipo] || "notifications-outline"} size={18} />
      </View>
      <View style={estilos.cartaoConteudo}>
        <View style={estilos.cartaoTopo}>
          <Text style={estilos.cartaoTitulo}>{notificacao.titulo}</Text>
          {!notificacao.lida ? (
            <View accessibilityElementsHidden importantForAccessibility="no" style={estilos.pillNova}>
              <Text style={estilos.pillNovaTexto}>Nova</Text>
            </View>
          ) : null}
        </View>
        <Text style={estilos.cartaoMensagem}>{notificacao.mensagem}</Text>
        <Text style={estilos.cartaoData}>{formatDate(notificacao.criadoEm)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo, padding: espacamentos.xl },
  cabecalho: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginBottom: espacamentos.sm },
  marcarTodas: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, paddingHorizontal: 4 },
  marcarTodasTexto: { color: cores.textoSuave, fontSize: tipografia.rotulo, fontWeight: "600" },
  corpo: { gap: espacamentos.sm, paddingBottom: espacamentos.xxl },
  cartao: {
    flexDirection: "row",
    gap: espacamentos.sm,
    backgroundColor: cores.fundoCartao,
    borderRadius: raios.md,
    padding: espacamentos.lg,
    borderLeftWidth: 3,
    borderLeftColor: "transparent"
  },
  cartaoNaoLido: { borderLeftColor: cores.destaque },
  iconeCirculo: { width: 32, height: 32, borderRadius: 16, backgroundColor: cores.fundoCartaoAtivo, alignItems: "center", justifyContent: "center" },
  cartaoConteudo: { flex: 1 },
  cartaoTopo: { flexDirection: "row", alignItems: "center", gap: espacamentos.sm },
  cartaoTitulo: { color: cores.texto, fontWeight: "700", fontSize: 14, flexShrink: 1 },
  pillNova: { backgroundColor: cores.informativoFundo, borderRadius: raios.sm, paddingHorizontal: 6, paddingVertical: 2 },
  pillNovaTexto: { color: cores.informativo, fontSize: 10, fontWeight: "800", letterSpacing: 0.3 },
  cartaoMensagem: { color: cores.textoRotulo, fontSize: tipografia.corpo, marginTop: 4 },
  cartaoData: { color: cores.textoSuave, fontSize: tipografia.legenda, marginTop: 6 },
  erro: { color: cores.erro, textAlign: "center", marginTop: 40 }
});
