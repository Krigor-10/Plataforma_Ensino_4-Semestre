/* ============================================================
   DASHBOARD COORDENADOR — Panorama do coordenador
   Proposta aprovada em 01/12 (docs/historico/dashboards/proposta-dashboard-
   coordenador-2026-12-01.png): KPIs alinhados como nos outros perfis e
   clicáveis, "Precisa da sua atenção" (curso concluído pelo professor
   aguardando revisão, chamados abertos), gráfico "Alunos inscritos por
   curso" (antes "aprovados", que confundia com aprovação em prova) com
   eixo até o maior valor e nomes inteiros, e cursos com situação e
   progresso (quem aguarda o coordenador vem primeiro).
   ============================================================ */
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MdChevronRight } from "react-icons/md";
import { TbBook, TbChartBar, TbClipboardCheck, TbClock, TbMessage, TbUsers } from "react-icons/tb";
import Botao from "../../components/Botao.jsx";
import CartaoEstatistica from "../../components/CartaoEstatistica.jsx";
import GraficoTaxaAdesao from "../../components/GraficoTaxaAdesao.jsx";
import LinhaCursoPanorama from "../../components/LinhaCursoPanorama.jsx";
import PainelAtencao from "../../components/PainelAtencao.jsx";
import { EmptyState } from "../../components/Primitives.jsx";
import { conclusaoGeral, useDesempenhoCursos } from "../../hooks/useDesempenhoCursos.js";
import { compactText } from "../../lib/format.js";
import { LARGURA_MAXIMA_BARRA_DEITADA } from "../../lib/graficos.js";
import { itemChamadosAbertos, plural, tempoDesde } from "../../lib/panorama.js";
import { SITUACAO_CURSO, rotuloSituacaoCurso, situacaoDoCurso, varianteSituacaoCurso } from "../../lib/situacaoCurso.js";

function ChartTooltipStyle() {
  return {
    background: "var(--cor-cartao)",
    border: "1px solid var(--cor-borda)",
    borderRadius: "8px",
    color: "var(--cor-texto-forte)",
    fontSize: "0.82rem"
  };
}

function seloDoCurso(curso) {
  const situacao = situacaoDoCurso(curso);
  if (situacao === SITUACAO_CURSO.AGUARDANDO_COORDENADOR) return { texto: "Aguardando você", variante: "aviso" };
  if (situacao === SITUACAO_CURSO.EM_ANDAMENTO) return { texto: "Em andamento", variante: "info" };
  return { texto: rotuloSituacaoCurso(situacao), variante: varianteSituacaoCurso(situacao) === "neutro" ? "sucesso" : varianteSituacaoCurso(situacao) };
}

export function DashboardCoordenador({
  chamadosAbertos = [],
  cursos = [],
  matriculas = [],
  onAbrirCurso,
  onMudarSecao,
  onNavigate,
  onSessionExpired,
  professores = [],
  turmas = [],
  usuario
}) {
  const professorPorId = new Map(professores.map((professor) => [Number(professor.id), professor]));
  const meusCursos = cursos.filter((curso) => Number(curso.coordenadorId) === Number(usuario.id));
  const idsMeusCursos = new Set(meusCursos.map((curso) => Number(curso.id)));
  const turmaPorCursoId = new Map(
    turmas.filter((turma) => idsMeusCursos.has(Number(turma.cursoId))).map((turma) => [Number(turma.cursoId), turma])
  );
  const { desempenhoPorCurso } = useDesempenhoCursos();

  // Professor da turma; sem turma, quem concluiu o curso.
  const nomeProfessor = (curso) => {
    const turma = turmaPorCursoId.get(Number(curso.id));
    const professorId = turma?.professorId ?? curso.concluidoPeloProfessorId;
    return (professorId != null && professorPorId.get(Number(professorId))?.nome) || null;
  };

  const matriculasAprovadas = matriculas.filter(
    (matricula) => idsMeusCursos.has(Number(matricula.cursoId)) && matricula.status === "Aprovada"
  );
  const totalAlunosInscritos = new Set(matriculasAprovadas.map((matricula) => matricula.alunoId)).size;
  const inscritosNoCurso = (cursoId) => matriculasAprovadas.filter((matricula) => Number(matricula.cursoId) === Number(cursoId)).length;

  const aguardandoRevisao = meusCursos.filter((curso) => situacaoDoCurso(curso) === SITUACAO_CURSO.AGUARDANDO_COORDENADOR);
  const taxaConclusao = conclusaoGeral(desempenhoPorCurso, idsMeusCursos);

  // ---- Precisa da sua atenção
  const MAXIMO_REVISAR = 3;
  const itensAtencao = aguardandoRevisao.slice(0, MAXIMO_REVISAR).map((curso) => {
    const quando = curso.concluidoPeloProfessorEm ? tempoDesde(curso.concluidoPeloProfessorEm) : "";
    return {
      id: `revisar-${curso.id}`,
      tom: "aviso",
      icone: <TbClipboardCheck size={18} />,
      titulo: `${curso.titulo} foi concluído pelo professor`,
      detalhe: [nomeProfessor(curso), "aguardando seu encerramento ou devolução", quando].filter(Boolean).join(" · "),
      acao: { rotulo: "Revisar", onClick: () => onAbrirCurso?.(curso.id), variante: "primario" }
    };
  });
  if (aguardandoRevisao.length > MAXIMO_REVISAR) {
    const restantes = aguardandoRevisao.length - MAXIMO_REVISAR;
    itensAtencao.push({
      id: "revisar-mais",
      tom: "aviso",
      icone: <TbClock size={18} />,
      titulo: `Mais ${plural(restantes, "curso aguardando", "cursos aguardando")} sua revisão`,
      detalhe: "Estão na tela Cursos, com o selo “Concluído · aguardando coordenador”",
      acao: { rotulo: "Ver cursos", onClick: () => onMudarSecao?.("cursos") }
    });
  }
  const chamados = itemChamadosAbertos(chamadosAbertos, (rota) => onNavigate?.(rota));
  if (chamados) {
    itensAtencao.push({
      id: "chamados",
      tom: "info",
      icone: <TbMessage size={18} />,
      titulo: chamados.titulo,
      detalhe: chamados.detalhe,
      acao: { rotulo: "Abrir", onClick: chamados.abrir }
    });
  }

  // ---- Gráfico: inscritos por curso (os 10 com mais inscritos).
  const MAXIMO_GRAFICO = 10;
  const dadosGrafico = meusCursos
    .map((curso) => ({
      inscritos: inscritosNoCurso(curso.id),
      titulo: curso.titulo,
      tituloCurto: compactText(curso.titulo, 40)
    }))
    .sort((a, b) => b.inscritos - a.inscritos)
    .slice(0, MAXIMO_GRAFICO);
  const maxInscritos = dadosGrafico.length ? Math.max(...dadosGrafico.map((item) => item.inscritos)) : 0;

  // ---- Cursos acompanhados: aguardando você primeiro, depois em andamento.
  const ordemSelo = { "Aguardando você": 0, "Em andamento": 1 };
  const cursosAcompanhados = meusCursos
    .map((curso) => {
      const desempenho = desempenhoPorCurso.get(Number(curso.id));
      const alunos = desempenho ? desempenho.totalAlunos : inscritosNoCurso(curso.id);
      return {
        curso,
        selo: seloDoCurso(curso),
        detalhe: [nomeProfessor(curso) || "Sem professor atribuído", plural(alunos, "aluno", "alunos")].join(" · "),
        percentual: desempenho ? desempenho.percentualConclusao : null
      };
    })
    .sort((a, b) => (ordemSelo[a.selo.texto] ?? 9) - (ordemSelo[b.selo.texto] ?? 9))
    .slice(0, 5);

  return (
    <main className="dashboard-coordenador">
      <header className="cabecalho-pagina">
        <div>
          <h1 className="cabecalho-pagina__titulo">Olá, {(usuario.nome ?? "").split(" ")[0]}</h1>
          <p className="cabecalho-pagina__subtitulo">Acompanhe cursos, professores e indicadores acadêmicos.</p>
        </div>
      </header>

      <section aria-labelledby="titulo-stats-coord">
        <h2 className="visualmente-oculto" id="titulo-stats-coord">Indicadores acadêmicos</h2>
        <div className="grade-estatisticas">
          <CartaoEstatistica icone={<TbBook size={22} />} onClick={() => onMudarSecao?.("cursos")} rotulo="Cursos sob coordenação" valor={meusCursos.length} />
          <CartaoEstatistica
            corBorda="var(--cor-info)"
            icone={<TbUsers size={22} />}
            onClick={() => onMudarSecao?.("cursos")}
            rotulo="Alunos inscritos"
            valor={totalAlunosInscritos}
          />
          <CartaoEstatistica
            corBorda="var(--cor-aviso)"
            icone={<TbClock size={22} />}
            onClick={() => (aguardandoRevisao.length === 1 ? onAbrirCurso?.(aguardandoRevisao[0].id) : onMudarSecao?.("cursos"))}
            rotulo="Aguardando sua revisão"
            valor={aguardandoRevisao.length}
          />
          <CartaoEstatistica
            corBorda="var(--cor-sucesso)"
            icone={<TbChartBar size={22} />}
            onClick={() => onMudarSecao?.("cursos")}
            rotulo="Conclusão dos alunos"
            valor={`${taxaConclusao}%`}
          />
        </div>
      </section>

      <PainelAtencao itens={itensAtencao} total={aguardandoRevisao.length + chamadosAbertos.length} />

      {dadosGrafico.length > 0 ? (
        <section aria-labelledby="titulo-grafico-coord" className="painel-secao" style={{ marginTop: "var(--espaco-xl)" }}>
          <header className="painel-secao__cabecalho">
            <h2 className="painel-secao__titulo" id="titulo-grafico-coord">Alunos inscritos por curso</h2>
            <span className="admin-grafico-subtitulo">
              {meusCursos.length > MAXIMO_GRAFICO ? `os ${MAXIMO_GRAFICO} com mais inscritos de ${meusCursos.length}` : "inscrições aprovadas"}
            </span>
          </header>
          <div className="painel-secao__conteudo admin-grafico-wrapper">
            <ResponsiveContainer height={Math.max(120, dadosGrafico.length * 40)} width="100%">
              <BarChart data={dadosGrafico} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
                <XAxis
                  allowDecimals={false}
                  axisLine={false}
                  domain={[0, Math.max(maxInscritos, 1)]}
                  tick={{ fill: "var(--cor-texto-mudo)", fontSize: 11 }}
                  tickLine={false}
                  type="number"
                />
                <YAxis axisLine={false} dataKey="tituloCurto" tick={{ fill: "var(--cor-texto-suave)", fontSize: 11 }} tickLine={false} type="category" width={230} />
                <Tooltip
                  contentStyle={ChartTooltipStyle()}
                  cursor={{ fill: "rgba(157,103,255,0.08)" }}
                  formatter={(valor) => [valor, "Alunos inscritos"]}
                  labelFormatter={(_rotulo, payload) => payload?.[0]?.payload?.titulo ?? ""}
                />
                <Bar dataKey="inscritos" maxBarSize={LARGURA_MAXIMA_BARRA_DEITADA} radius={[0, 4, 4, 0]}>
                  {dadosGrafico.map((item, indice) => (
                    <Cell fill={item.inscritos === maxInscritos && maxInscritos > 0 ? "var(--cor-marca-clara)" : "rgba(157,103,255,0.35)"} key={indice} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="titulo-turmas-coord" className="painel-secao" style={{ marginTop: "var(--espaco-xl)" }}>
        <header className="painel-secao__cabecalho">
          <h2 className="painel-secao__titulo" id="titulo-turmas-coord">Cursos acompanhados</h2>
          <Botao onClick={() => onMudarSecao?.("cursos")} tamanho="pequeno" variante="fantasma">
            Ver todos <MdChevronRight aria-hidden="true" size={14} />
          </Botao>
        </header>
        <div className="painel-secao__conteudo">
          {cursosAcompanhados.length > 0 ? (
            <ul className="lista-cursos-panorama" role="list">
              {cursosAcompanhados.map(({ curso, selo, detalhe, percentual }) => (
                <LinhaCursoPanorama
                  detalhe={detalhe}
                  key={curso.id}
                  onAbrir={() => onAbrirCurso?.(curso.id)}
                  percentual={percentual}
                  selo={selo}
                  titulo={curso.titulo}
                />
              ))}
            </ul>
          ) : (
            <EmptyState message="Nenhum curso acompanhado sob sua coordenação ainda." />
          )}
        </div>
      </section>

      <GraficoTaxaAdesao onSessionExpired={onSessionExpired} papel="Coordenador" />
    </main>
  );
}
