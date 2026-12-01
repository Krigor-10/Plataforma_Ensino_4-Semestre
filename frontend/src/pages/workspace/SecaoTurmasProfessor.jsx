import { useEffect, useMemo, useState } from "react";
import { TbAward, TbCertificate, TbCircleCheck, TbDownload, TbUsers } from "react-icons/tb";
import Botao from "../../components/Botao.jsx";
import BotaoVoltar from "../../components/BotaoVoltar.jsx";
import CartaoCursoModulo from "../../components/CartaoCursoModulo.jsx";
import CampoBuscaCursos from "../../components/CampoBuscaCursos.jsx";
import GradeCursosProfessor from "../../components/GradeCursosProfessor.jsx";
import SeloSituacaoCurso from "../../components/SeloSituacaoCurso.jsx";
import { InlineMessage } from "../../components/Primitives.jsx";
import { useToast } from "../../hooks/useToast.jsx";
import { ApiError, apiRequest, baixarArquivo } from "../../lib/api.js";
import { formatGrade, formatPercent } from "../../lib/format.js";
import PainelModulosDesempenho from "./PainelModulosDesempenho.jsx";

/* PROGRESSO DO PROFESSOR — Curso -> Modulos -> Materiais/Avaliacoes, via
   GET /Cursos/desempenho (escopado por professor autenticado) e o bloco
   compartilhado PainelModulosDesempenho (estilo do Progresso do aluno desde 30/11), tambem
   reaproveitado pela tela unica do curso (PainelCursoGestao.jsx).
   So nesta tela: "Exportar desempenho" (acao operacional que so faz sentido
   pra quem leciona a turma). Sem nenhuma acao de vinculo professor-curso —
   isso e exclusivo do Admin em SecaoProfessoresCurso.jsx. */
export function SecaoTurmasProfessor({ cursoPorId, onSessionExpired }) {
  const { mostrarToast } = useToast();
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [cursosDesempenho, setCursosDesempenho] = useState([]);
  const [cursoSelecionadoId, setCursoSelecionadoId] = useState(null);
  const [exportando, setExportando] = useState(false);
  const [erroExportacao, setErroExportacao] = useState("");
  const [buscaCursos, setBuscaCursos] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarDesempenho() {
      try {
        setCarregando(true);
        setErro("");
        const dados = await apiRequest("/Cursos/desempenho");

        if (!ativo) {
          return;
        }

        setCursosDesempenho(dados);
      } catch (err) {
        if (!ativo) {
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }

        setErro(err.message || "Não foi possível carregar o progresso dos cursos agora.");
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarDesempenho();
    return () => {
      ativo = false;
    };
  }, [onSessionExpired]);

  const cursoSelecionado = useMemo(
    () => cursosDesempenho.find((curso) => curso.cursoId === cursoSelecionadoId) || null,
    [cursoSelecionadoId, cursosDesempenho]
  );

  // Cartao do curso (PROMPT-agente-cabecalho-curso-5-telas.md, 2.5): o curso
  // completo (capa, situacao) vem de cursoPorId; sem ele, so o titulo.
  const cursoDoProgresso = cursoSelecionado
    ? cursoPorId.get(cursoSelecionado.cursoId) || { titulo: cursoSelecionado.cursoTitulo, imagemUrl: "" }
    : null;
  const totalModulosProgresso = cursoSelecionado?.modulos?.length ?? 0;
  const descricaoProgresso = cursoSelecionado
    ? [
        cursoSelecionado.turmaNome || null,
        `${totalModulosProgresso} módulo${totalModulosProgresso === 1 ? "" : "s"}`
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const percentualProgresso = cursoSelecionado ? Math.round(Number(cursoSelecionado.progressoMedio) || 0) : 0;

  function selecionarCurso(cursoId) {
    setCursoSelecionadoId(cursoId);
  }

  function voltarParaLista() {
    setCursoSelecionadoId(null);
  }

  /* Exportacao usa o turmaId do curso selecionado — o backend
     (ObterDesempenhoPorTurmaAsync) so devolve dados dessa turma, ja validando
     que ela pertence ao professor autenticado. */
  async function exportarDesempenho() {
    if (!cursoSelecionado?.turmaId || exportando) {
      return;
    }

    try {
      setExportando(true);
      setErroExportacao("");

      const { blob, nomeArquivo } = await baixarArquivo(`/Turmas/${cursoSelecionado.turmaId}/desempenho/exportar`);

      const urlObjeto = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = urlObjeto;
      link.download = nomeArquivo;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(urlObjeto);
      mostrarToast("Relatório de desempenho gerado com sucesso.", "sucesso");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }

      setErroExportacao(err.message || "Não foi possível exportar o desempenho agora.");
    } finally {
      setExportando(false);
    }
  }

  return (
    <div className="tela-progresso-professor">
      {erro ? <InlineMessage tone="error">{erro}</InlineMessage> : null}

      {carregando ? (
        <p className="texto-vazio texto-vazio--central" role="status">Carregando progresso dos cursos...</p>
      ) : !cursoSelecionado ? (
        <>
          <header className="cabecalho-pagina cabecalho-pagina--centralizado">
            <div>
              <h2 className="cabecalho-pagina__titulo">Progresso</h2>
              <p className="cabecalho-pagina__subtitulo">Análise de progresso e desempenho dos meus cursos.</p>
            </div>
            <CampoBuscaCursos onChange={setBuscaCursos} valor={buscaCursos} />
          </header>

          <GradeCursosProfessor
            busca={buscaCursos}
            comAbas
            cursos={cursosDesempenho.map((curso) => ({
              curso: cursoPorId.get(curso.cursoId) || { id: curso.cursoId, titulo: curso.cursoTitulo, descricao: "" },
              resumo: `${curso.totalAlunos} aluno${curso.totalAlunos === 1 ? "" : "s"} · ${curso.modulos.length} módulo${curso.modulos.length === 1 ? "" : "s"}`,
              rodapeEsquerda: `${curso.alunosAtivos} ativo${curso.alunosAtivos === 1 ? "" : "s"}`,
              badge: `Média ${formatGrade(curso.desempenhoMedio)}`,
              percentual: curso.progressoMedio
            }))}
            mensagemVazia="Você ainda não tem turmas atribuídas a nenhum curso."
            onSelecionar={selecionarCurso}
          />
        </>
      ) : (
        <>
          <BotaoVoltar caminho={`Progresso › ${cursoDoProgresso?.titulo || "Curso"}`} destino="Progresso" onClick={voltarParaLista} />

          {/* Cabecalho do curso (PROMPT-agente-cabecalho-curso-5-telas.md,
              item 2.5): os 4 cartoes grandes viram KPIs dentro do cartao. */}
          <CartaoCursoModulo
            curso={{ ...cursoDoProgresso, descricao: descricaoProgresso }}
            kpis={[
              { id: "alunos", icone: <TbUsers aria-hidden="true" size={16} />, rotulo: "Alunos", valor: cursoSelecionado.totalAlunos },
              {
                id: "concluiram",
                icone: <TbCircleCheck aria-hidden="true" size={16} />,
                rotulo: "Concluíram",
                valor: formatPercent(cursoSelecionado.percentualConclusao)
              },
              {
                id: "certificados",
                icone: <TbCertificate aria-hidden="true" size={16} />,
                rotulo: "Certificados",
                valor: Number(cursoSelecionado.certificadosEmitidos) || 0
              },
              {
                id: "desempenho",
                icone: <TbAward aria-hidden="true" size={16} />,
                rotulo: "Desempenho médio",
                valor: formatGrade(cursoSelecionado.desempenhoMedio)
              }
            ]}
            legendaProgresso={`${percentualProgresso}% de progresso médio dos alunos`}
            percentual={percentualProgresso}
            rotulo="Progresso do curso"
            seloElemento={cursoDoProgresso.id ? <SeloSituacaoCurso curso={cursoDoProgresso} /> : null}
            variante="medio"
          />

          {erroExportacao ? <InlineMessage tone="error">{erroExportacao}</InlineMessage> : null}

          {/* Pendencia 17 (30/11): abas Modulos | Avaliacoes do curso no estilo
              do Progresso do aluno; "Exportar desempenho" vai na linha das abas. */}
          <PainelModulosDesempenho
            acoes={
              <Botao disabled={exportando || !cursoSelecionado.turmaId} onClick={exportarDesempenho} tamanho="pequeno" variante="secundario">
                <TbDownload aria-hidden="true" size={16} /> {exportando ? "Gerando Excel..." : "Exportar desempenho"}
              </Botao>
            }
            curso={cursoSelecionado}
          />
        </>
      )}
    </div>
  );
}
