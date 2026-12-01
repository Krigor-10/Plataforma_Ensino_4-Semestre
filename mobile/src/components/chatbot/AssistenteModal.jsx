import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FormularioChamado from "./FormularioChamado.jsx";
import MeusChamados from "./MeusChamados.jsx";
import Toast from "../Toast.jsx";
import { ApiError } from "../../lib/api.js";
import {
  CODIGOS_INDISPONIBILIDADE,
  dividirNegrito,
  enviarFeedback,
  enviarMensagem,
  LIMITE_CARACTERES_PERGUNTA,
  obterConversaAtual,
  PAPEL_ASSISTENTE,
  PAPEL_USUARIO,
  rotaDoAppParaAcao
} from "../../lib/chatbot.js";
import { cores, espacamentos, raios, tipografia } from "../../lib/theme.js";
import { usePausaRecarga } from "../../lib/recargaAutomatica.js";

const ABA_CONVERSA = "conversa";
const ABA_CHAMADOS = "chamados";

function TextoComNegrito({ estilo, texto }) {
  return (
    <Text style={estilo}>
      {dividirNegrito(texto).map((parte, indice) => (
        <Text key={indice} style={parte.negrito ? estilos.negrito : null}>
          {parte.texto}
        </Text>
      ))}
    </Text>
  );
}

/* Assistente CodeRyse em tela cheia (docs/chatbot/chat-parte2-aluno-celular.png,
   item 2) - abas Conversa e Meus chamados, mesmo comportamento do web
   (PainelAssistente.jsx), sem streaming. Fica sempre montado no
   AlunoWorkspace (so a visibilidade muda), entao a conversa nao se perde ao
   fechar e abrir o chat. */
export default function AssistenteModal({
  chamadoInicialId = null,
  obterContexto,
  onChamadoInicialConsumido,
  onFechar,
  onIrPara,
  onSessionExpired,
  perguntaInicial = null,
  usuarioId = null,
  visivel
}) {
  usePausaRecarga(visivel);
  const insets = useSafeAreaInsets();
  const [aba, setAba] = useState(ABA_CONVERSA);
  const [mensagens, setMensagens] = useState([]);
  const [conversaId, setConversaId] = useState(null);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [jaCarregouHistorico, setJaCarregouHistorico] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [indisponibilidade, setIndisponibilidade] = useState(null);
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [contextoFormulario, setContextoFormulario] = useState(null);
  const [chamadoParaFocar, setChamadoParaFocar] = useState(null);
  const [aviso, setAviso] = useState("");
  const listaRef = useRef(null);
  const ultimaPerguntaComErroRef = useRef("");
  const ultimaChaveAutoEnviadaRef = useRef(null);

  useEffect(() => {
    if (!visivel || jaCarregouHistorico) {
      return undefined;
    }
    let ativo = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- busca o historico na primeira abertura do chat.
    setCarregandoHistorico(true);
    obterConversaAtual()
      .then((conversa) => {
        if (ativo && conversa) {
          setConversaId(conversa.id);
          setMensagens(conversa.mensagens || []);
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
        }
      })
      .finally(() => {
        if (ativo) {
          setJaCarregouHistorico(true);
          setCarregandoHistorico(false);
        }
      });
    return () => {
      ativo = false;
    };
  }, [visivel, jaCarregouHistorico, onSessionExpired]);

  // Atalho "Por quê?": abre o chat e envia a pergunta pronta, depois que o
  // historico carregar (para nao perder o conversaId de uma conversa aberta).
  useEffect(() => {
    if (!perguntaInicial || !jaCarregouHistorico || ultimaChaveAutoEnviadaRef.current === perguntaInicial.chave) {
      return;
    }
    ultimaChaveAutoEnviadaRef.current = perguntaInicial.chave;
    setAba(ABA_CONVERSA);
    setFormularioAberto(false);
    enviarPergunta(perguntaInicial.texto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perguntaInicial, jaCarregouHistorico]);

  // Notificacao de chamado abre direto o chamado na aba Meus chamados.
  useEffect(() => {
    if (!chamadoInicialId) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- abre o chamado pedido pela notificacao.
    setAba(ABA_CHAMADOS);
    setFormularioAberto(false);
    setChamadoParaFocar(chamadoInicialId);
    onChamadoInicialConsumido?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chamadoInicialId]);

  async function enviarPergunta(textoForcado) {
    const pergunta = String(textoForcado ?? texto).trim();
    if (!pergunta || pergunta.length > LIMITE_CARACTERES_PERGUNTA || enviando) {
      return;
    }

    setErroEnvio("");
    setIndisponibilidade(null);
    setTexto("");
    setEnviando(true);

    const idUsuario = `temp-usuario-${Date.now()}`;
    const idAssistente = `temp-assistente-${Date.now()}`;
    setMensagens((atuais) => [
      ...atuais,
      { id: idUsuario, papel: PAPEL_USUARIO, texto: pergunta, acoes: [] },
      { id: idAssistente, papel: PAPEL_ASSISTENTE, texto: "", acoes: [], aguardandoResposta: true }
    ]);

    try {
      const resultado = await enviarMensagem({ texto: pergunta, conversaId, contexto: obterContexto?.() ?? null });
      if (resultado.ok) {
        const { resposta } = resultado;
        setConversaId(resposta.conversaId);
        setMensagens((atuais) =>
          atuais.map((mensagem) =>
            mensagem.id === idAssistente
              ? { id: resposta.mensagemId, papel: PAPEL_ASSISTENTE, texto: resposta.texto, acoes: resposta.acoes || [] }
              : mensagem
          )
        );
        return;
      }

      setMensagens((atuais) => atuais.filter((mensagem) => mensagem.id !== idAssistente));
      if (CODIGOS_INDISPONIBILIDADE.has(resultado.codigo)) {
        setIndisponibilidade({ codigo: resultado.codigo, mensagem: resultado.mensagem });
      } else {
        ultimaPerguntaComErroRef.current = pergunta;
        setErroEnvio(resultado.mensagem);
      }
    } catch (err) {
      setMensagens((atuais) => atuais.filter((mensagem) => mensagem.id !== idAssistente));
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      ultimaPerguntaComErroRef.current = pergunta;
      setErroEnvio("Não foi possível falar com o assistente agora.");
    } finally {
      setEnviando(false);
    }
  }

  async function registrarFeedback(mensagemId, util) {
    setMensagens((atuais) => atuais.map((mensagem) => (mensagem.id === mensagemId ? { ...mensagem, util } : mensagem)));
    try {
      await enviarFeedback(mensagemId, util);
    } catch {
      // So telemetria: nao interrompe a conversa por isso.
    }
  }

  function abrirFormulario() {
    setContextoFormulario(obterContexto?.() ?? null);
    setFormularioAberto(true);
  }

  function chamadoCriado(chamado) {
    setFormularioAberto(false);
    setAba(ABA_CHAMADOS);
    setChamadoParaFocar(chamado.id);
    setAviso("Chamado aberto. A equipe responde em até 2 dias úteis, pelo sino de notificações.");
  }

  const mostrarBoasVindas = !carregandoHistorico && !conversaId && mensagens.length === 0;
  const restam = LIMITE_CARACTERES_PERGUNTA - texto.length;
  const ultimaPergunta = [...mensagens].reverse().find((mensagem) => mensagem.papel === PAPEL_USUARIO)?.texto || "";
  const envioBloqueado = enviando || Boolean(indisponibilidade);

  return (
    <Modal animationType="slide" onRequestClose={onFechar} presentationStyle="fullScreen" visible={visivel}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={estilos.container}>
        <View style={[estilos.cabecalho, { paddingTop: insets.top + espacamentos.md }]}>
          <View style={estilos.cabecalhoTopo}>
            <Ionicons color={cores.acento} name="chatbubble-ellipses" size={20} />
            <Text style={estilos.titulo}>Assistente CodeRyse</Text>
            <TouchableOpacity
              accessibilityHint="Fecha o assistente e volta para a tela anterior"
              accessibilityLabel="Fechar"
              accessibilityRole="button"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              onPress={onFechar}
            >
              <Ionicons color={cores.texto} name="close" size={24} />
            </TouchableOpacity>
          </View>
          <View accessibilityRole="tablist" style={estilos.abas}>
            {[
              { chave: ABA_CONVERSA, rotulo: "Conversa" },
              { chave: ABA_CHAMADOS, rotulo: "Meus chamados" }
            ].map((opcao) => {
              const ativa = aba === opcao.chave;
              return (
                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected: ativa }}
                  key={opcao.chave}
                  onPress={() => {
                    setAba(opcao.chave);
                    setFormularioAberto(false);
                  }}
                  style={[estilos.aba, ativa ? estilos.abaAtiva : null]}
                >
                  <Text style={[estilos.abaTexto, ativa ? estilos.abaTextoAtivo : null]}>{opcao.rotulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {aviso ? (
          <View style={estilos.toast}>
            <Toast mensagem={aviso} onFechar={() => setAviso("")} tipo="sucesso" />
          </View>
        ) : null}

        {aba === ABA_CHAMADOS ? (
          <View style={estilos.corpo}>
            <MeusChamados chamadoParaFocar={chamadoParaFocar} contexto={obterContexto?.() ?? null} onSessionExpired={onSessionExpired} usuarioId={usuarioId} />
          </View>
        ) : formularioAberto ? (
          <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + espacamentos.xl }} style={estilos.corpo}>
            <FormularioChamado
              contexto={contextoFormulario}
              conversaId={conversaId}
              onCancelar={() => setFormularioAberto(false)}
              onCriado={chamadoCriado}
              onSessionExpired={onSessionExpired}
              textoInicial={ultimaPergunta}
              usuarioId={usuarioId}
            />
          </ScrollView>
        ) : (
          <>
            <ScrollView
              contentContainerStyle={estilos.mensagens}
              onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: true })}
              ref={listaRef}
              style={estilos.corpo}
            >
              {carregandoHistorico ? (
                <ActivityIndicator color={cores.destaque} style={estilos.carregando} />
              ) : (
                <>
                  {mostrarBoasVindas ? (
                    <View style={[estilos.bolha, estilos.bolhaAssistente]}>
                      <Text style={estilos.bolhaTexto}>
                        Oi! Eu sou o Assistente CodeRyse. Posso ajudar com dúvidas sobre seus cursos, avaliações, certificados e pagamentos.
                      </Text>
                      <Text style={estilos.retencao}>As conversas são registradas por 90 dias para melhorar o atendimento.</Text>
                    </View>
                  ) : null}

                  {mensagens.map((mensagem) => {
                    const doAluno = mensagem.papel === PAPEL_USUARIO;
                    return (
                      <View key={mensagem.id} style={[estilos.bolha, doAluno ? estilos.bolhaAluno : estilos.bolhaAssistente]}>
                        {mensagem.aguardandoResposta ? (
                          <View accessibilityHint="Aguarde a resposta do assistente" accessibilityLabel="Assistente digitando" style={estilos.digitando}>
                            <ActivityIndicator color={cores.acento} size="small" />
                            <Text style={estilos.digitandoTexto}>Digitando…</Text>
                          </View>
                        ) : (
                          <TextoComNegrito estilo={estilos.bolhaTexto} texto={mensagem.texto} />
                        )}

                        {mensagem.acoes?.length > 0 ? (
                          <View style={estilos.acoes}>
                            {mensagem.acoes.map((acao) => {
                              const rotaApp = rotaDoAppParaAcao(acao.rota);
                              return rotaApp ? (
                                <TouchableOpacity
                                  accessibilityHint="Fecha o assistente e abre a tela indicada"
                                  accessibilityLabel={acao.rotulo}
                                  accessibilityRole="button"
                                  key={acao.rota}
                                  onPress={() => onIrPara?.(rotaApp)}
                                  style={estilos.acao}
                                >
                                  <Text style={estilos.acaoTexto}>{acao.rotulo} →</Text>
                                </TouchableOpacity>
                              ) : (
                                <Text key={acao.rota} style={estilos.acaoSemTela}>
                                  {acao.rotulo}
                                </Text>
                              );
                            })}
                          </View>
                        ) : null}

                        {!doAluno && !mensagem.aguardandoResposta && typeof mensagem.id === "number" ? (
                          <View style={estilos.feedback}>
                            <TouchableOpacity
                              accessibilityHint="Marca esta resposta como útil"
                              accessibilityLabel="Resposta útil"
                              accessibilityRole="button"
                              accessibilityState={{ selected: mensagem.util === true }}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              onPress={() => registrarFeedback(mensagem.id, true)}
                            >
                              <Ionicons color={mensagem.util === true ? cores.sucesso : cores.textoRotulo} name={mensagem.util === true ? "thumbs-up" : "thumbs-up-outline"} size={16} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              accessibilityHint="Marca esta resposta como não útil"
                              accessibilityLabel="Resposta não útil"
                              accessibilityRole="button"
                              accessibilityState={{ selected: mensagem.util === false }}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              onPress={() => registrarFeedback(mensagem.id, false)}
                            >
                              <Ionicons color={mensagem.util === false ? cores.erro : cores.textoRotulo} name={mensagem.util === false ? "thumbs-down" : "thumbs-down-outline"} size={16} />
                            </TouchableOpacity>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </>
              )}

              {erroEnvio ? (
                <View accessibilityRole="alert" style={estilos.erro}>
                  <Ionicons color={cores.erro} name="alert-circle" size={16} />
                  <Text style={estilos.erroTexto}>{erroEnvio}</Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      setErroEnvio("");
                      if (ultimaPerguntaComErroRef.current) {
                        enviarPergunta(ultimaPerguntaComErroRef.current);
                      }
                    }}
                  >
                    <Text style={estilos.tentarDeNovo}>Tentar novamente</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {indisponibilidade ? (
                <View accessibilityRole="alert" style={estilos.erro}>
                  <Ionicons color={cores.aviso} name="alert-circle" size={16} />
                  <Text style={estilos.erroTexto}>{indisponibilidade.mensagem}</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={estilos.rodapeSuporte}>
              <Text style={estilos.rodapeTexto}>Não resolveu? </Text>
              <TouchableOpacity accessibilityHint="Abre o formulário de chamado para a equipe" accessibilityRole="button" onPress={abrirFormulario}>
                <Text style={estilos.rodapeLink}>Falar com o suporte</Text>
              </TouchableOpacity>
            </View>

            <View style={[estilos.entrada, { paddingBottom: insets.bottom + espacamentos.md }]}>
              <TextInput
                accessibilityHint="Escreva sua dúvida para o Assistente CodeRyse"
                accessibilityLabel="Pergunta para o Assistente CodeRyse"
                editable={!envioBloqueado}
                maxLength={LIMITE_CARACTERES_PERGUNTA}
                multiline
                onChangeText={setTexto}
                placeholder="Digite sua dúvida..."
                placeholderTextColor={cores.textoRotulo}
                style={estilos.campo}
                value={texto}
              />
              {restam <= 50 ? <Text style={estilos.contador}>{restam}</Text> : null}
              <TouchableOpacity
                accessibilityHint="Envia a pergunta"
                accessibilityLabel="Enviar pergunta"
                accessibilityRole="button"
                accessibilityState={{ disabled: envioBloqueado || !texto.trim() }}
                disabled={envioBloqueado || !texto.trim()}
                onPress={() => enviarPergunta()}
                style={[estilos.enviar, envioBloqueado || !texto.trim() ? estilos.enviarDesabilitado : null]}
              >
                <Ionicons color={cores.texto} name="send" size={18} />
              </TouchableOpacity>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espacamentos.xl, paddingBottom: espacamentos.md, gap: espacamentos.md, borderBottomWidth: 1, borderBottomColor: cores.divisoria },
  cabecalhoTopo: { flexDirection: "row", alignItems: "center", gap: espacamentos.sm },
  titulo: { flex: 1, color: cores.texto, fontSize: tipografia.titulo, fontWeight: "800" },
  abas: { flexDirection: "row", gap: espacamentos.sm },
  aba: { paddingHorizontal: espacamentos.lg, paddingVertical: 8, borderRadius: raios.md, borderWidth: 1, borderColor: cores.bordaCartao, minHeight: 36, justifyContent: "center" },
  abaAtiva: { backgroundColor: cores.destaque, borderColor: cores.destaque },
  abaTexto: { color: cores.textoSuave, fontSize: tipografia.corpo, fontWeight: "600" },
  abaTextoAtivo: { color: cores.texto, fontWeight: "700" },
  toast: { paddingHorizontal: espacamentos.xl, paddingTop: espacamentos.sm },
  corpo: { flex: 1 },
  carregando: { marginTop: 40 },
  mensagens: { padding: espacamentos.xl, gap: espacamentos.md },
  bolha: { maxWidth: "88%", borderRadius: raios.lg, padding: espacamentos.md, gap: espacamentos.sm },
  bolhaAluno: { alignSelf: "flex-end", backgroundColor: "rgba(123, 47, 247, 0.25)", borderColor: cores.destaque, borderWidth: 1 },
  bolhaAssistente: { alignSelf: "flex-start", backgroundColor: cores.fundoCartao, borderColor: cores.bordaCartao, borderWidth: 1 },
  bolhaTexto: { color: cores.texto, fontSize: tipografia.corpo + 1, lineHeight: 21 },
  negrito: { fontWeight: "800" },
  retencao: { color: cores.textoRotulo, fontSize: tipografia.legenda },
  digitando: { flexDirection: "row", alignItems: "center", gap: espacamentos.sm },
  digitandoTexto: { color: cores.textoSuave, fontSize: tipografia.corpo },
  acoes: { flexDirection: "row", flexWrap: "wrap", gap: espacamentos.sm },
  acao: { backgroundColor: cores.destaque, borderRadius: raios.pilula, paddingHorizontal: espacamentos.md, paddingVertical: 8, minHeight: 36, justifyContent: "center" },
  acaoTexto: { color: cores.texto, fontWeight: "700", fontSize: tipografia.rotulo },
  acaoSemTela: { color: cores.textoSuave, fontSize: tipografia.rotulo, fontStyle: "italic" },
  feedback: { flexDirection: "row", gap: espacamentos.lg, marginTop: 2 },
  erro: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: espacamentos.sm, backgroundColor: cores.fundoCartao, borderRadius: raios.md, padding: espacamentos.md },
  erroTexto: { color: cores.texto, fontSize: tipografia.corpo, flexShrink: 1 },
  tentarDeNovo: { color: cores.acento, fontWeight: "700", fontSize: tipografia.corpo },
  rodapeSuporte: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingVertical: espacamentos.sm, borderTopWidth: 1, borderTopColor: cores.divisoria },
  rodapeTexto: { color: cores.textoSuave, fontSize: tipografia.rotulo },
  rodapeLink: { color: cores.acento, fontWeight: "700", fontSize: tipografia.rotulo },
  entrada: { flexDirection: "row", alignItems: "flex-end", gap: espacamentos.sm, paddingHorizontal: espacamentos.lg, paddingTop: espacamentos.sm },
  campo: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: cores.fundoCartao,
    borderColor: cores.bordaCartao,
    borderWidth: 1,
    borderRadius: raios.md,
    color: cores.texto,
    fontSize: tipografia.corpo,
    paddingHorizontal: espacamentos.md,
    paddingVertical: 10
  },
  contador: { color: cores.aviso, fontSize: tipografia.legenda, alignSelf: "center" },
  enviar: { width: 44, height: 44, borderRadius: raios.md, backgroundColor: cores.destaque, alignItems: "center", justifyContent: "center" },
  enviarDesabilitado: { opacity: 0.4 }
});
