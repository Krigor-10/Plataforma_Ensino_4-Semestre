import { useEffect, useMemo, useState } from "react";
import Botao from "../Botao.jsx";
import SelectSimples from "../SelectSimples.jsx";
import { apiRequest } from "../../lib/api.js";
import { abrirChamado } from "../../lib/chamadosApi.js";
import { ASSUNTOS_CHAMADO, assuntoPrecisaDeCurso } from "../../../../shared/assuntosChamado.js";

const LIMITE_CARACTERES_TEXTO = 1000;

// StatusMatricula (servidor): 0 Pendente, 1 Aprovada, 2 Rejeitada, 3 Cancelada.
const STATUS_MATRICULA_VALIDOS = new Set([0, 1, "Pendente", "Aprovada"]);

/**
 * Formulario de chamado (aba Conversa "Falar com o suporte" e botao "Novo
 * chamado" em Meus chamados). Desde 30/11 o aluno escolhe o ASSUNTO, e e ele
 * que decide quem responde: "Aula, conteudo ou avaliacao" pede o curso e vai
 * pro coordenador desse curso; o resto vai pra administracao. O assunto
 * comeca vazio de proposito (escolha consciente); o curso ja vem marcado
 * quando o aluno abriu o assistente de dentro de um curso.
 */
export default function FormularioChamado({ contexto, conversaId = null, textoInicial = "", usuarioId = null, onCancelar, onCriado }) {
  const [texto, setTexto] = useState(textoInicial);
  const [assunto, setAssunto] = useState("");
  const [cursoId, setCursoId] = useState(contexto?.cursoId ? String(contexto.cursoId) : "");
  const [cursosDoAluno, setCursosDoAluno] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const precisaDeCurso = assuntoPrecisaDeCurso(assunto);

  // Cursos em que o aluno esta inscrito (inscricao pendente ou aprovada), so
  // quando o assunto pede curso. /Matriculas/aluno nao traz o titulo, entao
  // cruza com /Cursos.
  useEffect(() => {
    if (!precisaDeCurso || cursosDoAluno !== null || !usuarioId) return;

    let efeitoAtivo = true;
    Promise.all([apiRequest(`/Matriculas/aluno/${usuarioId}`), apiRequest("/Cursos")])
      .then(([matriculas, cursos]) => {
        if (!efeitoAtivo) return;
        const tituloPorId = new Map((cursos || []).map((curso) => [Number(curso.id), curso.titulo]));
        const vistos = new Set();
        const lista = (matriculas || [])
          .filter((matricula) => STATUS_MATRICULA_VALIDOS.has(matricula.status))
          .filter((matricula) => !vistos.has(matricula.cursoId) && vistos.add(matricula.cursoId))
          .map((matricula) => ({ valor: String(matricula.cursoId), rotulo: tituloPorId.get(Number(matricula.cursoId)) || `Curso nº ${matricula.cursoId}` }))
          .sort((a, b) => a.rotulo.localeCompare(b.rotulo, "pt-BR"));
        setCursosDoAluno(lista);
      })
      .catch(() => {
        if (efeitoAtivo) setCursosDoAluno([]);
      });

    return () => {
      efeitoAtivo = false;
    };
  }, [cursosDoAluno, precisaDeCurso, usuarioId]);

  // Curso do contexto que nao esta entre os inscritos (ex.: tela de um curso
  // do catalogo) nao fica marcado.
  const cursoValido = useMemo(
    () => (cursosDoAluno ? cursosDoAluno.some((curso) => curso.valor === cursoId) : Boolean(cursoId)),
    [cursoId, cursosDoAluno]
  );

  const podeEnviar = Boolean(texto.trim()) && assunto !== "" && (!precisaDeCurso || (cursoId && cursoValido)) && !enviando;

  async function enviar(evento) {
    evento.preventDefault();
    if (!podeEnviar) return;

    setErro(null);
    setEnviando(true);

    try {
      const chamado = await abrirChamado({
        texto: texto.trim(),
        assunto: Number(assunto),
        cursoId: precisaDeCurso ? Number(cursoId) : null,
        conversaId
      });
      onCriado(chamado);
    } catch (err) {
      setErro(err?.message || "Não foi possível abrir o chamado agora. Tente de novo em alguns instantes.");
      setEnviando(false);
    }
  }

  const restamCaracteres = LIMITE_CARACTERES_TEXTO - texto.length;

  return (
    <form className="formulario-chamado" onSubmit={enviar}>
      <p className="formulario-chamado__intro">
        Conte para a nossa equipe o que está acontecendo. A resposta chega em até 2 dias úteis.
      </p>

      <div className="formulario-chamado__campo">
        <label htmlFor="formulario-chamado-assunto">Assunto *</label>
        <SelectSimples
          disabled={enviando}
          id="formulario-chamado-assunto"
          onChange={setAssunto}
          opcoes={ASSUNTOS_CHAMADO.map((item) => ({ valor: String(item.valor), rotulo: item.rotulo }))}
          placeholder="Escolha o assunto"
          value={assunto}
        />
      </div>

      {precisaDeCurso ? (
        <div className="formulario-chamado__campo">
          <label htmlFor="formulario-chamado-curso">Curso *</label>
          {cursosDoAluno !== null && cursosDoAluno.length === 0 ? (
            <p className="formulario-chamado__dica">
              Você ainda não está inscrito em nenhum curso. Para outras dúvidas, escolha outro assunto.
            </p>
          ) : (
            <SelectSimples
              disabled={enviando || cursosDoAluno === null}
              id="formulario-chamado-curso"
              onChange={setCursoId}
              opcoes={cursosDoAluno || []}
              placeholder={cursosDoAluno === null ? "Carregando seus cursos..." : "Escolha o curso"}
              value={cursoValido ? cursoId : ""}
            />
          )}
          <span className="formulario-chamado__dica">Quem responde é a coordenação do curso.</span>
        </div>
      ) : assunto !== "" ? (
        <span className="formulario-chamado__dica">Quem responde é a administração da plataforma.</span>
      ) : null}

      <label htmlFor="formulario-chamado-texto">Descreva sua dúvida ou problema</label>
      <textarea
        id="formulario-chamado-texto"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        maxLength={LIMITE_CARACTERES_TEXTO}
        rows={6}
        disabled={enviando}
      />
      <span
        className={`formulario-chamado__contador${restamCaracteres <= 50 ? " formulario-chamado__contador--limite" : ""}`}
      >
        {restamCaracteres}
      </span>

      {erro ? (
        <p className="formulario-chamado__erro" role="alert">{erro}</p>
      ) : null}

      <div className="formulario-chamado__acoes">
        <Botao type="button" variante="secundario" tamanho="pequeno" onClick={onCancelar} disabled={enviando}>
          Voltar
        </Botao>
        <Botao type="submit" variante="primario" tamanho="pequeno" disabled={!podeEnviar}>
          {enviando ? "Enviando..." : "Abrir chamado"}
        </Botao>
      </div>
    </form>
  );
}
