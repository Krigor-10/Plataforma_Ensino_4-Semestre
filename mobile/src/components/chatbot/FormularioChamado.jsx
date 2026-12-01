import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Botao from "../Botao.jsx";
import { apiRequest, ApiError } from "../../lib/api.js";
import { abrirChamado, LIMITE_CARACTERES_CHAMADO } from "../../lib/chatbot.js";
import { cores, espacamentos, raios, tipografia } from "../../lib/theme.js";
import { ASSUNTOS_CHAMADO, assuntoPrecisaDeCurso } from "../../../../shared/assuntosChamado.js";

// StatusMatricula (servidor): 0 Pendente, 1 Aprovada, 2 Rejeitada, 3 Cancelada.
const STATUS_MATRICULA_VALIDOS = new Set([0, 1, "Pendente", "Aprovada"]);

function OpcaoChip({ ativo, onPress, rotulo, desabilitado }) {
  return (
    <TouchableOpacity
      accessibilityHint="Escolhe esta opção"
      accessibilityLabel={rotulo}
      accessibilityRole="radio"
      accessibilityState={{ selected: ativo, disabled: desabilitado }}
      disabled={desabilitado}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      onPress={onPress}
      style={[estilos.chip, ativo ? estilos.chipAtivo : null]}
    >
      <Text style={[estilos.chipTexto, ativo ? estilos.chipTextoAtivo : null]}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

/* Formulario de chamado - mesmo fluxo do web (frontend/src/components/
   chatbot/FormularioChamado.jsx). Desde 30/11 o aluno escolhe o ASSUNTO, que
   decide quem responde: "Aula, conteudo ou avaliacao" pede o curso e vai pro
   coordenador dele; o resto vai pra administracao. No celular as opcoes sao
   chips (mais faceis de tocar que uma lista suspensa). */
export default function FormularioChamado({ contexto, conversaId = null, onCancelar, onCriado, onSessionExpired, textoInicial = "", usuarioId = null }) {
  const [texto, setTexto] = useState(textoInicial);
  const [assunto, setAssunto] = useState(null);
  const [cursoId, setCursoId] = useState(contexto?.cursoId ? Number(contexto.cursoId) : null);
  const [cursosDoAluno, setCursosDoAluno] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const precisaDeCurso = assuntoPrecisaDeCurso(assunto);

  useEffect(() => {
    if (!precisaDeCurso || cursosDoAluno !== null || !usuarioId) {
      return undefined;
    }
    let ativo = true;
    Promise.all([apiRequest(`/Matriculas/aluno/${usuarioId}`), apiRequest("/Cursos")])
      .then(([matriculas, cursos]) => {
        if (!ativo) {
          return;
        }
        const tituloPorId = new Map((cursos || []).map((curso) => [Number(curso.id), curso.titulo]));
        const vistos = new Set();
        const lista = (matriculas || [])
          .filter((matricula) => STATUS_MATRICULA_VALIDOS.has(matricula.status))
          .filter((matricula) => !vistos.has(matricula.cursoId) && vistos.add(matricula.cursoId))
          .map((matricula) => ({ id: Number(matricula.cursoId), titulo: tituloPorId.get(Number(matricula.cursoId)) || `Curso nº ${matricula.cursoId}` }))
          .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
        setCursosDoAluno(lista);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }
        if (ativo) {
          setCursosDoAluno([]);
        }
      });
    return () => {
      ativo = false;
    };
  }, [cursosDoAluno, onSessionExpired, precisaDeCurso, usuarioId]);

  const cursoValido = useMemo(
    () => (cursosDoAluno ? cursosDoAluno.some((curso) => curso.id === cursoId) : Boolean(cursoId)),
    [cursoId, cursosDoAluno]
  );

  const podeEnviar = Boolean(texto.trim()) && assunto !== null && (!precisaDeCurso || (cursoId && cursoValido)) && !enviando;

  async function enviar() {
    if (!podeEnviar) {
      return;
    }
    setErro("");
    setEnviando(true);
    try {
      const chamado = await abrirChamado({
        texto: texto.trim(),
        assunto,
        cursoId: precisaDeCurso ? cursoId : null,
        conversaId
      });
      onCriado(chamado);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setErro(err?.message || "Não foi possível abrir o chamado agora. Tente de novo em alguns instantes.");
      setEnviando(false);
    }
  }

  const restam = LIMITE_CARACTERES_CHAMADO - texto.length;

  return (
    <View style={estilos.container}>
      <Text style={estilos.intro}>Conte para a nossa equipe o que está acontecendo. A resposta chega em até 2 dias úteis.</Text>

      <Text style={estilos.rotulo}>Assunto *</Text>
      <View accessibilityHint="O assunto decide quem responde o chamado" accessibilityLabel="Assunto" accessibilityRole="radiogroup" style={estilos.chips}>
        {ASSUNTOS_CHAMADO.map((item) => (
          <OpcaoChip ativo={assunto === item.valor} desabilitado={enviando} key={item.valor} onPress={() => setAssunto(item.valor)} rotulo={item.rotulo} />
        ))}
      </View>

      {precisaDeCurso ? (
        <>
          <Text style={estilos.rotulo}>Curso *</Text>
          {cursosDoAluno === null ? (
            <ActivityIndicator color={cores.destaque} style={estilos.carregando} />
          ) : cursosDoAluno.length === 0 ? (
            <Text style={estilos.dica}>Você ainda não está inscrito em nenhum curso. Para outras dúvidas, escolha outro assunto.</Text>
          ) : (
            <View accessibilityHint="Curso do seu chamado" accessibilityLabel="Curso" accessibilityRole="radiogroup" style={estilos.chips}>
              {cursosDoAluno.map((curso) => (
                <OpcaoChip ativo={cursoId === curso.id} desabilitado={enviando} key={curso.id} onPress={() => setCursoId(curso.id)} rotulo={curso.titulo} />
              ))}
            </View>
          )}
          <Text style={estilos.dica}>Quem responde é a coordenação do curso.</Text>
        </>
      ) : assunto !== null ? (
        <Text style={estilos.dica}>Quem responde é a administração da plataforma.</Text>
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
        <Botao carregando={enviando} disabled={!podeEnviar} onPress={enviar} style={estilos.botao} variante="primario">
          Abrir chamado
        </Botao>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { padding: espacamentos.xl, gap: espacamentos.md },
  intro: { color: cores.textoSuave, fontSize: tipografia.corpo, lineHeight: 20 },
  rotulo: { color: cores.textoRotulo, fontSize: tipografia.rotulo, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: espacamentos.sm },
  chip: {
    borderRadius: raios.pilula,
    backgroundColor: cores.fundoCartao,
    borderWidth: 1,
    borderColor: cores.bordaCartao,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  chipAtivo: { backgroundColor: "rgba(123, 47, 247, 0.18)", borderColor: cores.destaque },
  chipTexto: { color: cores.textoSuave, fontWeight: "600", fontSize: tipografia.legenda },
  chipTextoAtivo: { color: cores.acento, fontWeight: "700" },
  dica: { color: cores.textoRotulo, fontSize: tipografia.legenda },
  carregando: { alignSelf: "flex-start" },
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
