import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import AlunoHeaderBar from "../../components/AlunoHeaderBar.jsx";
import AssistenteModal from "../../components/chatbot/AssistenteModal.jsx";
import { AssistenteProvider } from "../../components/chatbot/AssistenteContexto.jsx";
import BotaoAssistente from "../../components/chatbot/BotaoAssistente.jsx";
import CabecalhoSimples from "../../components/CabecalhoSimples.jsx";
import MenuLateral from "../../components/MenuLateral.jsx";
import ModalConfirmarSaida from "../../components/ModalConfirmarSaida.jsx";
import PainelXp from "../../components/PainelXp.jsx";
import AlunoTabsNavigator from "./AlunoTabsNavigator.jsx";
import BuscaScreen from "./BuscaScreen.jsx";
import CatalogoScreen from "./CatalogoScreen.jsx";
import CertificadoDetalheScreen from "./CertificadoDetalheScreen.jsx";
import PerfilScreen from "./PerfilScreen.jsx";
import NotificacoesScreen from "./NotificacoesScreen.jsx";
import { ApiError } from "../../lib/api.js";
import { montarContextoTela } from "../../lib/chatbot.js";
import { EMPTY_SNAPSHOT, loadAlunoSnapshot } from "../../lib/dashboard.js";
import { useRecargaAutomatica } from "../../lib/recargaAutomatica.js";
import { cores } from "../../lib/theme.js";
import { ROUTES } from "../../lib/routes.js";
import { calcularXp } from "../../../../shared/xp.js";

const AlunoStack = createNativeStackNavigator();

// Telas empilhadas que usam o cabecalho leve (seta + titulo) em vez do
// HeaderGlobal+ScreenIndicator completo — ver CabecalhoSimples.jsx. Busca
// fica fora: tem seu proprio cabecalho embutido (voltar + campo de busca),
// entao recebe `header: () => null` em vez de um titulo aqui.
const TITULOS_CABECALHO_SIMPLES = {
  [ROUTES.PERFIL]: "Meu perfil",
  [ROUTES.CATALOGO]: "Catálogo",
  [ROUTES.NOTIFICACOES]: "Notificações",
  [ROUTES.CERTIFICADO_DETALHE]: "Certificado"
};

export default function AlunoWorkspace({ onLogout, onSessionExpired, onUsuarioAtualizado, usuario }) {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [notificacoesVersao, setNotificacoesVersao] = useState(0);
  const [menuAberto, setMenuAberto] = useState(false);
  const [rotaAtivaChave, setRotaAtivaChave] = useState(null);
  const [confirmandoSaida, setConfirmandoSaida] = useState(false);
  const [painelXpAberto, setPainelXpAberto] = useState(false);
  // Assistente CodeRyse (fase 3 do chatbot): chat em tela cheia, aberto pelo
  // botao "?", pelos atalhos "Por quê?" ou por uma notificacao de chamado.
  const [assistenteAberto, setAssistenteAberto] = useState(false);
  const [perguntaInicialAssistente, setPerguntaInicialAssistente] = useState(null);
  const [chamadoInicialAssistente, setChamadoInicialAssistente] = useState(null);

  // Mesma lista que a Home ja usa pra "Meus cursos" (snapshot.progressos.
  // cursos) decide se o aluno tem pelo menos uma matricula com acesso
  // liberado - sem isso, nem a linha da Inicio nem o chip das outras abas
  // aparecem (docs/historico/gamificacao/PROMPT-agente-barra-xp-mobile.md, item 2).
  // Um calculo so aqui, repassado pro chip (AlunoHeaderBar) e pra Inicio
  // (AlunoTabsNavigator -> HomeScreen) - nada duplicado nas telas.
  const xp = useMemo(() => {
    const temMatriculaLiberada = (snapshot.progressos.cursos || []).length > 0;
    return temMatriculaLiberada ? calcularXp(snapshot.progressos) : null;
  }, [snapshot.progressos]);
  // Guarda o `navigation` do AlunoStack recebido via screenOptions (o mesmo
  // objeto que cada tela ja recebe) pra poder navegar a partir do menu
  // lateral, que fica fora da arvore do Navigator (nao e um Screen).
  const navigationRef = useRef(null);

  // Ref em vez de dependencia direta: onSessionExpired e recriada a cada
  // render do App raiz (nao usa useCallback la), entao inclui-la nas
  // dependencias de recarregar faria o useEffect de carregamento inicial
  // (abaixo) refazer a busca a cada render em vez de so no mount.
  const onSessionExpiredRef = useRef(onSessionExpired);
  useEffect(() => {
    onSessionExpiredRef.current = onSessionExpired;
  });

  // `silenciosa` (recarga automatica, pendencia 16 de 30/11): se falhar,
  // mantem os dados que ja estao na tela em vez de trocar por erro.
  const recarregar = useCallback(async ({ silenciosa = false } = {}) => {
    try {
      const proximoSnapshot = await loadAlunoSnapshot(usuario);
      // Sem mudanca, mantem o mesmo objeto: as telas nao re-renderizam a
      // cada minuto a toa.
      setSnapshot((atual) => (JSON.stringify(atual) === JSON.stringify(proximoSnapshot) ? atual : proximoSnapshot));
      setErro("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpiredRef.current?.();
        return;
      }

      if (silenciosa) {
        return;
      }

      setErro(err.message || "Não foi possível carregar seus dados agora.");
    } finally {
      setCarregando(false);
    }
  }, [usuario]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- busca inicial dos dados do Aluno ao montar o workspace; e o padrao recomendado de fetch-on-mount, nao ha estado derivado alternativo aqui.
    recarregar();
  }, [recarregar]);

  // Busca de novo ao voltar para o app e a cada 1 minuto, para o aluno ver o
  // que o professor publicou/editou sem fechar o app (pausa com janela aberta).
  const recarregarSilenciosamente = useCallback(() => recarregar({ silenciosa: true }), [recarregar]);
  useRecargaAutomatica({ ativo: !carregando && !erro, onRecarregar: recarregarSilenciosamente });

  function tentarNovamente() {
    setCarregando(true);
    recarregar();
  }

  const valorAssistente = useMemo(
    () => ({
      perguntar: (texto) => {
        setPerguntaInicialAssistente({ texto, chave: Date.now() });
        setAssistenteAberto(true);
      },
      abrirChamado: (chamadoId) => {
        setChamadoInicialAssistente(chamadoId);
        setAssistenteAberto(true);
      }
    }),
    []
  );

  // Contexto da tela no momento da pergunta (aba atual e curso aberto), lido
  // do estado do navegador - mesmas chaves que o web manda.
  const obterContextoAssistente = useCallback(() => montarContextoTela(navigationRef.current?.getState?.()), []);

  function irParaDoAssistente(rotaApp) {
    setAssistenteAberto(false);
    navigationRef.current?.navigate(ROUTES.ALUNO_TABS, { screen: rotaApp });
  }

  function navegarDoMenu(rota) {
    setMenuAberto(false);
    navigationRef.current?.navigate(rota);
  }

  function solicitarSairDoMenu() {
    setMenuAberto(false);
    setConfirmandoSaida(true);
  }

  const mostrarBotaoAssistente = rotaAtivaChave === null && !carregando && !erro && !menuAberto && !assistenteAberto;

  return (
    <AssistenteProvider value={valorAssistente}>
    <View style={estilos.container}>
      <AlunoStack.Navigator
        screenListeners={({ route }) => ({
          // Reporta a rota ativa do AlunoStack pro MenuLateral.jsx destacar o
          // item certo (fora da arvore do Navigator, sem acesso direto a
          // route). ALUNO_TABS (as 5 abas) limpa o destaque: nenhum item do
          // menu corresponde a uma aba da bottom bar. Era responsabilidade
          // de AlunoHeaderBar.jsx antes desta rodada — agora Perfil/Catalogo/
          // Notificacoes usam CabecalhoSimples.jsx e Busca nao tem header
          // nenhum, entao precisa viver no proprio Navigator pra continuar
          // funcionando nas 5 rotas.
          focus: () => setRotaAtivaChave(route.name === ROUTES.ALUNO_TABS ? null : route.name)
        })}
        screenOptions={({ route, navigation }) => {
          navigationRef.current = navigation;

          // Busca tem seu proprio cabecalho embutido (voltar + campo de
          // busca) — ver BuscaScreen.jsx.
          if (route.name === ROUTES.BUSCA) {
            return { animation: "slide_from_right", header: () => null };
          }

          const tituloCabecalhoSimples = TITULOS_CABECALHO_SIMPLES[route.name];
          if (tituloCabecalhoSimples) {
            return {
              animation: "slide_from_right",
              header: () => <CabecalhoSimples onVoltar={() => navigation.goBack()} titulo={tituloCabecalhoSimples} />
            };
          }

          return {
            animation: "slide_from_right",
            header: () => (
              <AlunoHeaderBar
                navigation={navigation}
                notificacoesVersao={notificacoesVersao}
                onAbrirMenu={() => setMenuAberto(true)}
                onAbrirXp={() => setPainelXpAberto(true)}
                route={route}
                usuario={usuario}
                xp={xp}
              />
            )
          };
        }}
      >
        <AlunoStack.Screen name={ROUTES.ALUNO_TABS}>
          {() => (
            <AlunoTabsNavigator
              carregando={carregando}
              erro={erro}
              onAbrirXp={() => setPainelXpAberto(true)}
              onRecarregar={recarregar}
              onSessionExpired={onSessionExpired}
              snapshot={snapshot}
              tentarNovamente={tentarNovamente}
              usuario={usuario}
              xp={xp}
            />
          )}
        </AlunoStack.Screen>
        <AlunoStack.Screen name={ROUTES.PERFIL}>
          {() => (
            <PerfilScreen
              onLogout={onLogout}
              onSessionExpired={onSessionExpired}
              onUsuarioAtualizado={onUsuarioAtualizado}
              usuario={usuario}
            />
          )}
        </AlunoStack.Screen>
        <AlunoStack.Screen name={ROUTES.NOTIFICACOES}>
          {() => (
            <NotificacoesScreen
              onNotificacoesAtualizadas={() => setNotificacoesVersao((atual) => atual + 1)}
              onSessionExpired={onSessionExpired}
            />
          )}
        </AlunoStack.Screen>
        <AlunoStack.Screen name={ROUTES.CATALOGO}>
          {() => (
            <CatalogoScreen
              onRecarregar={recarregar}
              onSessionExpired={onSessionExpired}
              snapshot={snapshot}
              usuario={usuario}
            />
          )}
        </AlunoStack.Screen>
        <AlunoStack.Screen name={ROUTES.BUSCA}>
          {({ navigation }) => <BuscaScreen navigation={navigation} onVoltar={() => navigation.goBack()} snapshot={snapshot} />}
        </AlunoStack.Screen>
        <AlunoStack.Screen component={CertificadoDetalheScreen} name={ROUTES.CERTIFICADO_DETALHE} />
      </AlunoStack.Navigator>

      <MenuLateral
        aberto={menuAberto}
        onFechar={() => setMenuAberto(false)}
        onNavegar={navegarDoMenu}
        onSolicitarSair={solicitarSairDoMenu}
        rotaAtiva={rotaAtivaChave}
        usuario={usuario}
      />

      <ModalConfirmarSaida onCancelar={() => setConfirmandoSaida(false)} onConfirmar={onLogout} visivel={confirmandoSaida} />

      <PainelXp onFechar={() => setPainelXpAberto(false)} visivel={painelXpAberto} xp={xp} />

      {mostrarBotaoAssistente ? <BotaoAssistente onPress={() => setAssistenteAberto(true)} /> : null}

      <AssistenteModal
        chamadoInicialId={chamadoInicialAssistente}
        obterContexto={obterContextoAssistente}
        onChamadoInicialConsumido={() => setChamadoInicialAssistente(null)}
        onFechar={() => setAssistenteAberto(false)}
        onIrPara={irParaDoAssistente}
        onSessionExpired={onSessionExpired}
        perguntaInicial={perguntaInicialAssistente}
        usuarioId={usuario?.id ?? null}
        visivel={assistenteAberto}
      />
    </View>
    </AssistenteProvider>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo }
});
