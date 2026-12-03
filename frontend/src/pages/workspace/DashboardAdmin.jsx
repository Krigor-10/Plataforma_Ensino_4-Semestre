/* ============================================================
   DASHBOARD ADMIN — Painel administrativo (Etapa 2 do reskin)
   Replica TelaDashboardAdmin do protótipo. O KPI "Taxa de
   conclusao" busca GET /Cursos/inscricoes (mesma fonte da tela
   Inscrições) e soma concluíram/inscritos entre todos os cursos -
   antes era "Taxa de aprovacao" de matrícula, que ficou sempre
   100% desde que a matrícula deixou de ser aprovada manualmente
   (PROMPT-agente-tela-inscricoes.md). O botao de resetar dados de
   demonstracao nao existe: e um recurso do modo mock do protótipo,
   sem equivalente no backend real.
   ============================================================ */
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MdAssignmentTurnedIn, MdBarChart, MdPeople, MdSchool } from "react-icons/md";
import { TbCash, TbClock, TbMessage, TbTag, TbUpload } from "react-icons/tb";
import CartaoEstatistica from "../../components/CartaoEstatistica.jsx";
import GraficoTaxaAdesao from "../../components/GraficoTaxaAdesao.jsx";
import PainelAtencao from "../../components/PainelAtencao.jsx";
import { mapById } from "../../lib/dashboard.js";
import { LARGURA_MAXIMA_BARRA_EM_PE } from "../../lib/graficos.js";
import { ApiError, apiRequest } from "../../lib/api.js";
import { parseApiDate } from "../../lib/format.js";
import { dinheiroCurto, itemChamadosAbertos, plural } from "../../lib/panorama.js";
import { SITUACAO_CURSO, situacaoDoCurso } from "../../lib/situacaoCurso.js";

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_EXTENSO = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/* Generaliza o grafico "X por mes" pra qualquer lista com data (matriculas
   por dataSolicitacao, alunos por dataCadastro) - evita duplicar a mesma
   logica de janela de 6 meses pros dois graficos do Dashboard Admin.
   A janela termina no mes ATUAL (docs/historico/dashboards, 01/12): antes terminava
   no mes do ultimo registro, e cada grafico mostrava um periodo diferente
   com o mesmo rotulo "ultimos 6 meses". `hoje` existe para os testes. */
export function gerarDadosPorMes(itens, obterData, hoje = new Date()) {
  const base = hoje;

  return Array.from({ length: 6 }, (_, indice) => {
    const referencia = new Date(base.getFullYear(), base.getMonth() - (5 - indice), 1);
    const total = itens.filter((item) => {
      const data = parseApiDate(obterData(item));
      return data && data.getFullYear() === referencia.getFullYear() && data.getMonth() === referencia.getMonth();
    }).length;

    return { mes: MESES_PT[referencia.getMonth()], total };
  });
}

function ChartTooltipStyle() {
  return {
    background: "var(--cor-cartao)",
    border: "1px solid var(--cor-borda)",
    borderRadius: "8px",
    color: "var(--cor-texto-forte)",
    fontSize: "0.82rem"
  };
}

const MODELO_GRATUITO = 1;

// "2026-12-01" (primeiro dia do mês de `hoje`) para o filtro "de" de
// GET /Cursos/inscricoes, que filtra a Receita pela data do pagamento.
function inicioDoMes(hoje) {
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  return `${hoje.getFullYear()}-${mes}-01`;
}

/* Docs/dashboards (proposta aprovada em 01/12): "Acesso rápido" (repetia o
   menu lateral) deu lugar a "Precisa da sua atenção"; sai "Conversão" (100%
   sempre que todo cadastrado compra algo) e entra "Vendas do mês". */
export function DashboardAdmin({
  alunos = [],
  chamadosAbertos = [],
  coordenadores = [],
  cursos = [],
  hoje = new Date(),
  matriculas = [],
  onMudarSecao,
  onNavigate,
  onSessionExpired,
  professores = [],
  usuario
}) {
  const alunosAtivos = alunos.filter((aluno) => aluno.ativo).length;
  const totalUsuarios = alunos.length + professores.length + coordenadores.length;
  const matriculasAprovadas = matriculas.filter((matricula) => matricula.status === "Aprovada");

  // PROMPT-agente-tela-inscricoes.md, item 9: "Taxa de aprovacao" (sempre
  // 100% desde que a matricula deixou de ser aprovada manualmente) vira
  // "Taxa de conclusao" = concluiram / inscritos, somado entre todos os
  // cursos, com os mesmos dados da tela Inscricoes (sem filtro de periodo).
  const [inscricoes, setInscricoes] = useState([]);
  const [inscricoesDoMes, setInscricoesDoMes] = useState([]);
  const filtroMes = inicioDoMes(hoje);

  useEffect(() => {
    let ativo = true;

    // Mesmos dados da tela Inscrições, filtrados pelo mês atual: a Receita
    // (e a das tentativas extras) conta pela data do pagamento.
    apiRequest(`/Cursos/inscricoes?de=${filtroMes}`)
      .then((dados) => {
        if (ativo && Array.isArray(dados)) setInscricoesDoMes(dados);
      })
      .catch(() => {});

    apiRequest("/Cursos/inscricoes")
      .then((dados) => {
        if (ativo) {
          setInscricoes(dados);
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
        }
        // Falha ao carregar nao deve quebrar o resto do Dashboard - o KPI so
        // fica em 0% (mesmo tratamento silencioso ja usado em outros
        // carregamentos auxiliares desta tela, ex. status de certificado).
      });

    return () => {
      ativo = false;
    };
  }, [filtroMes, onSessionExpired]);

  const totalInscritos = inscricoes.reduce((total, curso) => total + curso.inscritos, 0);
  const totalConcluiram = inscricoes.reduce((total, curso) => total + curso.concluiram, 0);
  const taxaConclusao = totalInscritos ? Math.round((totalConcluiram / totalInscritos) * 100) : 0;

  const cursoPorId = mapById(cursos);
  // Conversao: cadastro -> pelo menos uma matricula aprovada (matricula e
  // sempre automatica hoje, entao isso mede adesao real, nao aprovacao
  // manual). Aquisicao: nao existe endpoint admin com pagamento confirmado
  // (so /Pagamentos/aluno, escopado ao proprio aluno) - matricula em curso
  // pago e o sinal mais proximo sem inventar dado, por isso o rotulo fica
  // "em cursos pagos" em vez de "compras confirmadas".
  const matriculasEmCursoPago = matriculasAprovadas.filter((matricula) => cursoPorId.get(matricula.cursoId)?.ehGratuito === false).length;

  // Cursos em que o Admin precisa agir: Gratuito encerrado (vira pacote,
  // plano fluxo-venda-cursos, Round 6) e Pago concluído pelo professor
  // ("Pronto para publicar"). Acompanhado encerrado não tem ação do Admin.
  const cursosAguardandoPublicacao = useMemo(
    () =>
      cursos.filter((curso) => {
        const situacao = situacaoDoCurso(curso);
        return (
          situacao === SITUACAO_CURSO.PRONTO_PARA_PUBLICAR ||
          (situacao === SITUACAO_CURSO.ENCERRADO && Number(curso.modeloCurso) === MODELO_GRATUITO)
        );
      }),
    [cursos]
  );

  const vendasDoMes = inscricoesDoMes.reduce(
    (total, curso) => total + (Number(curso.receita) || 0) + (Number(curso.receitaTentativasExtras) || 0),
    0
  );
  const cursosComPendente = inscricoes.filter((curso) => Number(curso.pendentes) > 0);
  const totalPendentes = cursosComPendente.reduce((total, curso) => total + Number(curso.pendentes), 0);

  const abrirCurso = (cursoId) => onNavigate?.(`/app/cursos/${cursoId}`);
  const itensAtencao = cursosAguardandoPublicacao.slice(0, 3).map((curso) => {
    const pago = situacaoDoCurso(curso) === SITUACAO_CURSO.PRONTO_PARA_PUBLICAR;
    return {
      id: `publicar-${curso.id}`,
      tom: "aviso",
      icone: <TbUpload size={18} />,
      titulo: pago ? `${curso.titulo} foi concluído pelo professor` : `${curso.titulo} foi encerrado pelo coordenador`,
      detalhe: pago ? "Pronto para publicar no catálogo" : "Pronto para virar pacote e ser publicado no catálogo",
      acao: { rotulo: "Abrir curso", onClick: () => abrirCurso(curso.id), variante: "primario" }
    };
  });
  if (cursosAguardandoPublicacao.length > 3) {
    const restantes = cursosAguardandoPublicacao.length - 3;
    itensAtencao.push({
      id: "publicar-mais",
      tom: "aviso",
      icone: <TbTag size={18} />,
      titulo: `Mais ${plural(restantes, "curso aguardando", "cursos aguardando")} publicação`,
      detalhe: "Estão na aba Encerrados da tela Cursos",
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
  if (totalPendentes > 0) {
    const nomes = cursosComPendente.slice(0, 2).map((curso) => curso.titulo).join(", ");
    itensAtencao.push({
      id: "pagamentos-pendentes",
      tom: "marca",
      icone: <TbClock size={18} />,
      titulo: plural(totalPendentes, "pagamento pendente", "pagamentos pendentes"),
      detalhe: `Vencem em até 3 dias · ${nomes}${cursosComPendente.length > 2 ? "…" : ""}`,
      acao: { rotulo: "Ver inscrições", onClick: () => onMudarSecao?.("matriculas") }
    });
  }

  const kpis = [
    { icone: <MdPeople size={22} />, onClick: () => onMudarSecao?.("alunos"), rotulo: "Usuários", valor: totalUsuarios },
    { corBorda: "var(--cor-info)", icone: <MdSchool size={22} />, onClick: () => onMudarSecao?.("alunos"), rotulo: "Alunos ativos", valor: alunosAtivos },
    { corBorda: "var(--cor-sucesso)", icone: <MdBarChart size={22} />, onClick: () => onMudarSecao?.("matriculas"), rotulo: "Conclusão dos alunos", valor: `${taxaConclusao}%` },
    {
      corBorda: "var(--cor-sucesso)",
      icone: <TbCash size={22} />,
      onClick: () => onMudarSecao?.("matriculas"),
      rotulo: `Vendas em ${MESES_EXTENSO[hoje.getMonth()]}`,
      valor: dinheiroCurto(vendasDoMes)
    },
    { corBorda: "var(--cor-marca)", icone: <MdAssignmentTurnedIn size={22} />, onClick: () => onMudarSecao?.("matriculas"), rotulo: "Alunos em cursos pagos", valor: matriculasEmCursoPago },
    {
      corBorda: "var(--cor-aviso)",
      icone: <TbTag size={22} />,
      onClick: () => (cursosAguardandoPublicacao.length === 1 ? abrirCurso(cursosAguardandoPublicacao[0].id) : onMudarSecao?.("cursos")),
      rotulo: "Aguardando publicação",
      valor: cursosAguardandoPublicacao.length
    }
  ];

  const dadosGraficoMatriculas = gerarDadosPorMes(matriculas, (matricula) => matricula.dataSolicitacao, hoje);
  const maxTotalMatriculas = Math.max(...dadosGraficoMatriculas.map((item) => item.total), 1);
  const dadosGraficoCadastros = gerarDadosPorMes(alunos, (aluno) => aluno.dataCadastro, hoje);
  const maxTotalCadastros = Math.max(...dadosGraficoCadastros.map((item) => item.total), 1);
  const periodoGraficos = `${dadosGraficoMatriculas[0].mes.toLowerCase()} a ${dadosGraficoMatriculas[5].mes.toLowerCase()} · últimos 6 meses`;

  return (
    <div className="dashboard-admin">
      <header className="cabecalho-pagina">
        <div>
          <h1 className="cabecalho-pagina__titulo">Olá, {(usuario?.nome ?? "").split(" ")[0]}</h1>
          <p className="cabecalho-pagina__subtitulo">Visão geral da plataforma</p>
        </div>
      </header>

      <section aria-label="Métricas gerais da plataforma">
        <div className="grade-estatisticas grade-estatisticas--compacta-6">
          {kpis.map((kpi) => (
            <CartaoEstatistica corBorda={kpi.corBorda} icone={kpi.icone} key={kpi.rotulo} onClick={kpi.onClick} rotulo={kpi.rotulo} valor={kpi.valor} />
          ))}
        </div>
      </section>

      <PainelAtencao itens={itensAtencao} total={cursosAguardandoPublicacao.length + chamadosAbertos.length + totalPendentes} />

      <div className="grade-2" style={{ marginTop: "var(--espaco-lg)" }}>
        <section aria-labelledby="titulo-grafico-matriculas" className="painel-secao">
          <header className="painel-secao__cabecalho">
            <h2 className="painel-secao__titulo" id="titulo-grafico-matriculas">Inscrições por mês</h2>
            <span className="admin-grafico-subtitulo">{periodoGraficos}</span>
          </header>
          <div className="painel-secao__conteudo admin-grafico-wrapper">
            <ResponsiveContainer height={220} width="100%">
              <BarChart barCategoryGap="30%" data={dadosGraficoMatriculas} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis axisLine={false} dataKey="mes" tick={{ fill: "var(--cor-texto-suave)", fontSize: 12 }} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} tick={{ fill: "var(--cor-texto-mudo)", fontSize: 11 }} tickLine={false} width={36} />
                <Tooltip cursor={{ fill: "rgba(157,103,255,0.08)" }} contentStyle={ChartTooltipStyle()} formatter={(valor) => [valor, "Inscrições"]} />
                <Bar dataKey="total" maxBarSize={LARGURA_MAXIMA_BARRA_EM_PE} radius={[4, 4, 0, 0]}>
                  {dadosGraficoMatriculas.map((item, indice) => (
                    <Cell fill={item.total === maxTotalMatriculas ? "var(--cor-marca-clara)" : "rgba(157,103,255,0.35)"} key={indice} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-labelledby="titulo-grafico-cadastros" className="painel-secao">
          <header className="painel-secao__cabecalho">
            <h2 className="painel-secao__titulo" id="titulo-grafico-cadastros">Novos alunos cadastrados</h2>
            <span className="admin-grafico-subtitulo">{periodoGraficos}</span>
          </header>
          <div className="painel-secao__conteudo admin-grafico-wrapper">
            <ResponsiveContainer height={220} width="100%">
              <BarChart barCategoryGap="30%" data={dadosGraficoCadastros} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis axisLine={false} dataKey="mes" tick={{ fill: "var(--cor-texto-suave)", fontSize: 12 }} tickLine={false} />
                <YAxis allowDecimals={false} axisLine={false} tick={{ fill: "var(--cor-texto-mudo)", fontSize: 11 }} tickLine={false} width={36} />
                <Tooltip cursor={{ fill: "rgba(34,197,94,0.08)" }} contentStyle={ChartTooltipStyle()} formatter={(valor) => [valor, "Alunos"]} />
                <Bar dataKey="total" maxBarSize={LARGURA_MAXIMA_BARRA_EM_PE} radius={[4, 4, 0, 0]}>
                  {dadosGraficoCadastros.map((item, indice) => (
                    <Cell fill={item.total === maxTotalCadastros ? "var(--cor-sucesso)" : "rgba(34,197,94,0.35)"} key={indice} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <GraficoTaxaAdesao onSessionExpired={onSessionExpired} papel="Admin" />
    </div>
  );
}
