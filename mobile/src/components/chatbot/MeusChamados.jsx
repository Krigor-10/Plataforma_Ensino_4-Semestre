import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Botao from "../Botao.jsx";
import { ApiError } from "../../lib/api.js";
import {
  dentroDoPrazoDeReabertura,
  LIMITE_CARACTERES_CHAMADO,
  listarMeusChamados,
  PRAZO_REABERTURA_DIAS,
  reabrirChamado,
  responderChamado,
  ROTULO_STATUS_CHAMADO,
  STATUS_CHAMADO_RESOLVIDO
} from "../../lib/chatbot.js";
import { formatDate } from "../../lib/format.js";
import FormularioChamado from "./FormularioChamado.jsx";
import { rotuloAssuntoChamado } from "../../../../shared/assuntosChamado.js";
import { cores, espacamentos, raios, tipografia } from "../../lib/theme.js";

const COR_STATUS = {
  1: { cor: cores.aviso, fundo: cores.avisoFundo },
  2: { cor: cores.informativo, fundo: cores.informativoFundo },
  3: { cor: cores.sucesso, fundo: cores.sucessoFundo }
};

function SeloStatus({ status }) {
  const visual = COR_STATUS[status] || COR_STATUS[1];
  return (
    <View style={[estilos.selo, { backgroundColor: visual.fundo }]}>
      <Text style={[estilos.seloTexto, { color: visual.cor }]}>{ROTULO_STATUS_CHAMADO[status] || "Aberto"}</Text>
    </View>
  );
}

/* Aba "Meus chamados" - lista, conversa, responder e reabrir em ate 7 dias
   (mesmas regras do web, AbaMeusChamados.jsx). `chamadoParaFocar` abre um
   chamado direto (notificacao de chamado ou chamado recem-aberto). */
export default function MeusChamados({ chamadoParaFocar, contexto = null, onSessionExpired, usuarioId }) {
  const [chamados, setChamados] = useState([]);
  // "Novo chamado" (30/11): o formulario abre aqui mesmo; ao criar, o
  // chamado entra no topo da lista e ja abre.
  const [criandoChamado, setCriandoChamado] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [selecionadoId, setSelecionadoId] = useState(null);
  const [resposta, setResposta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroAcao, setErroAcao] = useState("");
  const [reabrindo, setReabrindo] = useState(false);

  useEffect(() => {
    let ativo = true;
    listarMeusChamados()
      .then((lista) => {
        if (ativo) {
          setChamados(lista || []);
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
        setErro("Não foi possível carregar seus chamados agora.");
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

  useEffect(() => {
    if (chamadoParaFocar && chamados.some((chamado) => chamado.id === chamadoParaFocar)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- abre o chamado pedido assim que a lista chega (notificacao ou chamado recem-criado).
      setSelecionadoId(chamadoParaFocar);
    }
  }, [chamadoParaFocar, chamados]);

  const selecionado = useMemo(() => chamados.find((chamado) => chamado.id === selecionadoId) || null, [chamados, selecionadoId]);

  async function enviarResposta() {
    const texto = resposta.trim();
    if (!texto || enviando || !selecionado) {
      return;
    }
    setErroAcao("");
    setEnviando(true);
    try {
      const atualizado = await responderChamado(selecionado.id, texto);
      setChamados((atuais) => atuais.map((chamado) => (chamado.id === atualizado.id ? atualizado : chamado)));
      setResposta("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErroAcao("Não foi possível enviar sua resposta agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function reabrir() {
    if (!selecionado || reabrindo) {
      return;
    }
    setErroAcao("");
    setReabrindo(true);
    try {
      await reabrirChamado(selecionado.id);
      setChamados((await listarMeusChamados()) || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErroAcao("Não foi possível reabrir este chamado agora.");
    } finally {
      setReabrindo(false);
    }
  }

  if (carregando) {
    return <ActivityIndicator color={cores.destaque} style={estilos.carregando} />;
  }

  if (erro) {
    return <Text style={estilos.estado}>{erro}</Text>;
  }

  if (criandoChamado) {
    return (
      <ScrollView>
        <FormularioChamado
          contexto={contexto}
          onCancelar={() => setCriandoChamado(false)}
          onCriado={(chamado) => {
            setChamados((atual) => [chamado, ...atual.filter((item) => item.id !== chamado.id)]);
            setCriandoChamado(false);
            setSelecionadoId(chamado.id);
          }}
          onSessionExpired={onSessionExpired}
          usuarioId={usuarioId}
        />
      </ScrollView>
    );
  }

  if (!selecionado) {
    return (
      <ScrollView contentContainerStyle={estilos.lista}>
        <View style={estilos.topo}>
          <Text style={estilos.quantidade}>
            {chamados.length} chamado{chamados.length === 1 ? "" : "s"}
          </Text>
          <Botao onPress={() => setCriandoChamado(true)} style={estilos.novoChamado} variante="primario">
            + Novo chamado
          </Botao>
        </View>
        {chamados.length === 0 ? (
          <Text style={estilos.estado}>Você ainda não abriu nenhum chamado. Use “Novo chamado” para falar com a nossa equipe.</Text>
        ) : (
          chamados.map((chamado) => (
            <TouchableOpacity
              accessibilityHint="Abre a conversa deste chamado"
              accessibilityLabel={`Chamado: ${chamado.resumo}. ${ROTULO_STATUS_CHAMADO[chamado.status] || "Aberto"}`}
              accessibilityRole="button"
              key={chamado.id}
              onPress={() => setSelecionadoId(chamado.id)}
              style={estilos.item}
            >
              <Text numberOfLines={2} style={estilos.itemAssunto}>
                {chamado.resumo}
              </Text>
              <View style={estilos.itemMeta}>
                <Text numberOfLines={1} style={estilos.itemCurso}>
                  {rotuloAssuntoChamado(chamado)}
                </Text>
                <SeloStatus status={chamado.status} />
              </View>
              <Text style={estilos.itemData}>{formatDate(chamado.atualizadoEm)}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    );
  }

  const podeReabrir = dentroDoPrazoDeReabertura(selecionado);
  const resolvidoForaDoPrazo = selecionado.status === STATUS_CHAMADO_RESOLVIDO && !podeReabrir;

  return (
    <View style={estilos.detalhe}>
      <TouchableOpacity
        accessibilityHint="Volta para a lista de chamados"
        accessibilityLabel="Voltar para Meus chamados"
        accessibilityRole="button"
        onPress={() => setSelecionadoId(null)}
        style={estilos.voltar}
      >
        <Ionicons color={cores.acento} name="chevron-back" size={16} />
        <Text style={estilos.voltarTexto}>Meus chamados</Text>
      </TouchableOpacity>

      <View style={estilos.detalheCabecalho}>
        <Text numberOfLines={1} style={estilos.itemCurso}>
          {rotuloAssuntoChamado(selecionado)}
        </Text>
        <SeloStatus status={selecionado.status} />
      </View>

      <ScrollView contentContainerStyle={estilos.conversa} style={estilos.conversaScroll}>
        {(selecionado.mensagens || []).map((mensagem) => {
          const minha = mensagem.autorId === usuarioId;
          return (
            <View key={mensagem.id} style={[estilos.bolha, minha ? estilos.bolhaMinha : estilos.bolhaEquipe]}>
              {!minha ? <Text style={estilos.autor}>{mensagem.autorNome}</Text> : null}
              <Text style={estilos.bolhaTexto}>{mensagem.texto}</Text>
            </View>
          );
        })}
      </ScrollView>

      {erroAcao ? (
        <Text accessibilityRole="alert" style={estilos.erro}>
          {erroAcao}
        </Text>
      ) : null}

      {resolvidoForaDoPrazo ? (
        <Text style={estilos.aviso}>
          Chamado resolvido há mais de {PRAZO_REABERTURA_DIAS} dias. Para um novo problema, abra outro chamado.
        </Text>
      ) : podeReabrir ? (
        <Botao carregando={reabrindo} disabled={reabrindo} icone="refresh" onPress={reabrir} variante="secundario">
          Reabrir
        </Botao>
      ) : (
        <View style={estilos.responder}>
          <TextInput
            accessibilityHint="Mensagem para a equipe de suporte"
            accessibilityLabel="Responder ao chamado"
            editable={!enviando}
            maxLength={LIMITE_CARACTERES_CHAMADO}
            multiline
            onChangeText={setResposta}
            placeholder="Escreva sua resposta..."
            placeholderTextColor={cores.textoRotulo}
            style={estilos.campo}
            value={resposta}
          />
          <TouchableOpacity
            accessibilityHint="Envia a resposta para a equipe"
            accessibilityLabel="Enviar resposta"
            accessibilityRole="button"
            accessibilityState={{ disabled: enviando || !resposta.trim() }}
            disabled={enviando || !resposta.trim()}
            onPress={enviarResposta}
            style={[estilos.enviar, enviando || !resposta.trim() ? estilos.enviarDesabilitado : null]}
          >
            {enviando ? <ActivityIndicator color={cores.texto} size="small" /> : <Ionicons color={cores.texto} name="send" size={18} />}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  carregando: { marginTop: 40 },
  estado: { color: cores.textoSuave, fontSize: tipografia.corpo, textAlign: "center", padding: espacamentos.xl, lineHeight: 20 },
  lista: { padding: espacamentos.xl, gap: espacamentos.sm },
  topo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espacamentos.sm, marginBottom: espacamentos.sm },
  quantidade: { color: cores.textoRotulo, fontSize: tipografia.legenda },
  novoChamado: { paddingHorizontal: espacamentos.lg },
  item: { backgroundColor: cores.fundoCartao, borderColor: cores.bordaCartao, borderWidth: 1, borderRadius: raios.md, padding: espacamentos.lg, gap: 6 },
  itemAssunto: { color: cores.texto, fontWeight: "700", fontSize: tipografia.corpo },
  itemMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espacamentos.sm },
  itemCurso: { color: cores.textoSuave, fontSize: tipografia.rotulo, flexShrink: 1 },
  itemData: { color: cores.textoRotulo, fontSize: tipografia.legenda },
  selo: { borderRadius: raios.pilula, paddingHorizontal: 8, paddingVertical: 2 },
  seloTexto: { fontSize: tipografia.legenda, fontWeight: "800" },
  detalhe: { flex: 1, padding: espacamentos.xl, gap: espacamentos.md },
  voltar: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, alignSelf: "flex-start" },
  voltarTexto: { color: cores.acento, fontWeight: "700", fontSize: tipografia.corpo },
  detalheCabecalho: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espacamentos.sm },
  conversaScroll: { flex: 1 },
  conversa: { gap: espacamentos.sm, paddingBottom: espacamentos.md },
  bolha: { maxWidth: "85%", borderRadius: raios.md, padding: espacamentos.md },
  bolhaMinha: { alignSelf: "flex-end", backgroundColor: "rgba(123, 47, 247, 0.25)", borderColor: cores.destaque, borderWidth: 1 },
  bolhaEquipe: { alignSelf: "flex-start", backgroundColor: cores.fundoCartao, borderColor: cores.bordaCartao, borderWidth: 1 },
  autor: { color: cores.acento, fontSize: tipografia.legenda, fontWeight: "700", marginBottom: 2 },
  bolhaTexto: { color: cores.texto, fontSize: tipografia.corpo, lineHeight: 20 },
  erro: { color: cores.erro, fontSize: tipografia.corpo },
  aviso: { color: cores.textoSuave, fontSize: tipografia.corpo, lineHeight: 20 },
  responder: { flexDirection: "row", alignItems: "flex-end", gap: espacamentos.sm },
  campo: {
    flex: 1,
    maxHeight: 120,
    minHeight: 44,
    backgroundColor: cores.fundoCartao,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.md,
    color: cores.texto,
    fontSize: tipografia.corpo,
    paddingHorizontal: espacamentos.md,
    paddingVertical: 10
  },
  enviar: { width: 44, height: 44, borderRadius: raios.md, backgroundColor: cores.destaque, alignItems: "center", justifyContent: "center" },
  enviarDesabilitado: { opacity: 0.4 }
});
