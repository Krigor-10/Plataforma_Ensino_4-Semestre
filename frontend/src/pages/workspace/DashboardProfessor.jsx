/* ============================================================
   DASHBOARD PROFESSOR — Panorama do professor
   Proposta aprovada em 01/12 (docs/historico/dashboards/proposta-dashboard-
   professor-2026-12-01.png): KPIs clicáveis e úteis, "Precisa da sua
   atenção" (curso devolvido/reaberto, avaliação e itens em rascunho),
   "Meus cursos" com alunos, % concluíram e situação, e avaliações com o
   nome do curso (rascunho primeiro). O professor não recebe chamados (vão
   para o Admin ou o coordenador), por isso não há linha de chamados.
   ============================================================ */
import { useEffect, useMemo, useState } from "react";
import { TbArrowBackUp, TbArrowUpRight, TbBook, TbCirclePlus, TbClipboardCheck, TbPencil, TbUsers } from "react-icons/tb";
import Botao from "../../components/Botao.jsx";
import CartaoEstatistica from "../../components/CartaoEstatistica.jsx";
import Insignia from "../../components/Insignia.jsx";
import LinhaCursoPanorama from "../../components/LinhaCursoPanorama.jsx";
import PainelAtencao from "../../components/PainelAtencao.jsx";
import { useDesempenhoCursos } from "../../hooks/useDesempenhoCursos.js";
import { apiRequest } from "../../lib/api.js";
import { normalizePublicationStatus } from "../../lib/format.js";
import { SITUACAO_CURSO, situacaoDoCurso } from "../../lib/situacaoCurso.js";

const TIPO_QUIZ = 1;
const RASCUNHO = "Rascunho";
const PUBLICADO = "Publicado";

// Aviso "Devolucao"/"Reabertura" do coordenador por curso (o mesmo endpoint
// da grade de cursos do professor). Erro de rede: sem avisos.
function useSituacaoCoordenador() {
  const [porCursoId, setPorCursoId] = useState(() => new Map());

  useEffect(() => {
    let efeitoAtivo = true;
    Promise.resolve()
      .then(() => apiRequest("/Cursos/meus/situacao-coordenador"))
      .then((lista) => {
        if (efeitoAtivo && Array.isArray(lista)) {
          setPorCursoId(new Map(lista.map((item) => [Number(item.cursoId), item])));
        }
      })
      .catch(() => {});
    return () => {
      efeitoAtivo = false;
    };
  }, []);

  return porCursoId;
}

function seloDoCurso(curso, aviso) {
  if (aviso?.aviso === "Devolucao") return { texto: "Devolvido", variante: "erro" };
  if (aviso?.aviso === "Reabertura") return { texto: "Reaberto", variante: "aviso" };
  const situacao = situacaoDoCurso(curso);
  if (situacao === SITUACAO_CURSO.EM_ANDAMENTO) return { texto: "Em montagem", variante: "aviso" };
  if (situacao === SITUACAO_CURSO.AGUARDANDO_COORDENADOR) return { texto: "Com o coordenador", variante: "info" };
  return { texto: "Encerrado", variante: "sucesso" };
}

function plural(n, um, varios) {
  return `${n} ${n === 1 ? um : varios}`;
}

export function DashboardProfessor({
  avaliacoes = [],
  conteudos = [],
  cursos = [],
  modulos = [],
  onMudarSecao,
  onNavigate,
  usuario
}) {
  const idsCursos = useMemo(() => new Set(cursos.map((curso) => Number(curso.id))), [cursos]);
  // GET /Avaliacoes nem sempre traz cursoTitulo: o nome vem da lista de cursos.
  const tituloDoCurso = (item) => item.cursoTitulo || cursos.find((curso) => Number(curso.id) === Number(item.cursoId))?.titulo || "";
  const avisosCoordenador = useSituacaoCoordenador();
  const { desempenhoPorCurso } = useDesempenhoCursos();

  // Quiz (tipoAvaliacao 1) não é avaliação formal: fica na trilha, mas conta
  // como item em rascunho.
  const avaliacoesDosCursos = avaliacoes.filter((avaliacao) => idsCursos.has(Number(avaliacao.cursoId)));
  const avaliacoesFormais = avaliacoesDosCursos.filter((avaliacao) => Number(avaliacao.tipoAvaliacao) !== TIPO_QUIZ);
  const statusDe = (item) => normalizePublicationStatus(item.statusPublicacao);

  const avaliacoesPublicadas = avaliacoesFormais.filter((avaliacao) => statusDe(avaliacao) === PUBLICADO).length;
  const avaliacoesRascunho = avaliacoesFormais.filter((avaliacao) => statusDe(avaliacao) === RASCUNHO);
  const conteudosRascunho = conteudos.filter((conteudo) => idsCursos.has(Number(conteudo.cursoId)) && statusDe(conteudo) === RASCUNHO);
  const quizzesRascunho = avaliacoesDosCursos.filter(
    (avaliacao) => Number(avaliacao.tipoAvaliacao) === TIPO_QUIZ && statusDe(avaliacao) === RASCUNHO
  );
  const itensRascunho = conteudosRascunho.length + quizzesRascunho.length + avaliacoesRascunho.length;

  const alunosAtivos = [...desempenhoPorCurso.entries()]
    .filter(([cursoId]) => idsCursos.has(Number(cursoId)))
    .reduce((total, [, item]) => total + item.alunosAtivos, 0);

  const abrirCurso = (cursoId) => onNavigate?.(`/app/conteudos/${cursoId}`);
  const abrirAvaliacoes = (cursoId) => onNavigate?.(cursoId ? `/app/avaliacoes/${cursoId}` : "/app/avaliacoes");

  // ---- Precisa da sua atenção
  const itensAtencao = [];
  cursos.forEach((curso) => {
    const aviso = avisosCoordenador.get(Number(curso.id));
    if (!aviso?.aviso) return;
    const devolvido = aviso.aviso === "Devolucao";
    const partes = [];
    if (aviso.avisoMotivo) partes.push(`“${aviso.avisoMotivo}”`);
    if (aviso.avisoPerfilAutor) partes.push(`por ${aviso.avisoPerfilAutor === "Admin" ? "Admin" : "coordenador"}`);
    itensAtencao.push({
      id: `aviso-${curso.id}`,
      tom: devolvido ? "erro" : "aviso",
      icone: <TbArrowBackUp size={18} />,
      titulo: `${curso.titulo} foi ${devolvido ? "devolvido" : "reaberto"} para ajustes`,
      detalhe: partes.join(" · ") || "Veja a avaliação do coordenador na tela do curso.",
      acao: { rotulo: "Abrir curso", onClick: () => abrirCurso(curso.id), variante: "primario" }
    });
  });
  avaliacoesRascunho.slice(0, 2).forEach((avaliacao) => {
    itensAtencao.push({
      id: `avaliacao-${avaliacao.id}`,
      tom: "aviso",
      icone: <TbClipboardCheck size={18} />,
      titulo: `${avaliacao.titulo} está em rascunho`,
      detalhe: `${tituloDoCurso(avaliacao) || "Curso"} · os alunos ainda não veem`,
      acao: { rotulo: "Abrir", onClick: () => abrirAvaliacoes(avaliacao.cursoId) }
    });
  });
  const rascunhosDeTrilha = conteudosRascunho.length + quizzesRascunho.length;
  if (rascunhosDeTrilha > 0) {
    const cursosComRascunho = new Set([...conteudosRascunho, ...quizzesRascunho].map((item) => Number(item.cursoId)));
    const primeiroCurso = [...cursosComRascunho][0];
    itensAtencao.push({
      id: "rascunhos-trilha",
      tom: "marca",
      icone: <TbPencil size={18} />,
      titulo: `${plural(rascunhosDeTrilha, "conteúdo ou quiz", "conteúdos e quizzes")} em rascunho`,
      detalhe: `Em ${plural(cursosComRascunho.size, "curso", "cursos")} · publique para os alunos verem`,
      acao: { rotulo: "Ver", onClick: () => (cursosComRascunho.size === 1 ? abrirCurso(primeiroCurso) : onMudarSecao?.("conteudos")) }
    });
  }

  // ---- Meus cursos: devolvido/reaberto primeiro, depois em montagem.
  const ordemSelo = { Devolvido: 0, Reaberto: 1, "Em montagem": 2, "Com o coordenador": 3, Encerrado: 4 };
  const linhasCursos = cursos
    .map((curso) => {
      const selo = seloDoCurso(curso, avisosCoordenador.get(Number(curso.id)));
      const desempenho = desempenhoPorCurso.get(Number(curso.id));
      const totalModulos = modulos.filter((modulo) => Number(modulo.cursoId) === Number(curso.id)).length;
      const detalhe = [desempenho ? plural(desempenho.totalAlunos, "aluno", "alunos") : null, plural(totalModulos, "módulo", "módulos")]
        .filter(Boolean)
        .join(" · ");
      return { curso, selo, detalhe, percentual: desempenho ? desempenho.percentualConclusao : null };
    })
    .sort((a, b) => (ordemSelo[a.selo.texto] ?? 9) - (ordemSelo[b.selo.texto] ?? 9))
    .slice(0, 5);

  // ---- Avaliações: rascunho primeiro, depois as mais novas.
  const minhasAvaliacoes = [...avaliacoesFormais]
    .sort((a, b) => {
      const rascunhoA = statusDe(a) === RASCUNHO ? 0 : 1;
      const rascunhoB = statusDe(b) === RASCUNHO ? 0 : 1;
      if (rascunhoA !== rascunhoB) return rascunhoA - rascunhoB;
      return new Date(b.criadoEm || 0).getTime() - new Date(a.criadoEm || 0).getTime();
    })
    .slice(0, 4);

  return (
    <main className="dashboard-professor">
      <header className="cabecalho-pagina">
        <div>
          <h1 className="cabecalho-pagina__titulo">Olá, Prof. {(usuario.nome ?? "").split(" ")[0]}</h1>
          <p className="cabecalho-pagina__subtitulo">Gerencie seus cursos, avaliações e conteúdos didáticos.</p>
        </div>
      </header>

      <section aria-labelledby="titulo-stats-prof">
        <h2 className="visualmente-oculto" id="titulo-stats-prof">Resumo do professor</h2>
        <div className="grade-estatisticas">
          <CartaoEstatistica icone={<TbBook size={22} />} onClick={() => onMudarSecao?.("conteudos")} rotulo="Meus cursos" valor={cursos.length} />
          <CartaoEstatistica
            corBorda="var(--cor-info)"
            icone={<TbUsers size={22} />}
            onClick={() => onMudarSecao?.("turmas")}
            rotulo="Alunos ativos"
            valor={alunosAtivos}
          />
          <CartaoEstatistica
            corBorda="var(--cor-aviso)"
            icone={<TbPencil size={22} />}
            onClick={() => onMudarSecao?.("conteudos")}
            rotulo="Itens em rascunho"
            valor={itensRascunho}
          />
          <CartaoEstatistica
            corBorda="var(--cor-sucesso)"
            icone={<TbClipboardCheck size={22} />}
            onClick={() => onMudarSecao?.("avaliacoes")}
            rotulo="Avaliações publicadas"
            valor={avaliacoesPublicadas}
          />
        </div>
      </section>

      <PainelAtencao itens={itensAtencao} />

      <div className="grade-2" style={{ marginTop: "var(--espaco-xl)" }}>
        <section aria-labelledby="titulo-meus-cursos" className="painel-secao">
          <header className="painel-secao__cabecalho">
            <h2 className="painel-secao__titulo" id="titulo-meus-cursos">Meus cursos</h2>
            <Botao onClick={() => onMudarSecao?.("conteudos")} tamanho="pequeno" variante="fantasma">
              Ver todos <TbArrowUpRight aria-hidden="true" size={14} />
            </Botao>
          </header>
          <div className="painel-secao__conteudo">
            {linhasCursos.length > 0 ? (
              <ul className="lista-cursos-panorama" role="list">
                {linhasCursos.map(({ curso, selo, detalhe, percentual }) => (
                  <LinhaCursoPanorama
                    detalhe={detalhe}
                    key={curso.id}
                    onAbrir={() => abrirCurso(curso.id)}
                    percentual={percentual}
                    selo={selo}
                    titulo={curso.titulo}
                  />
                ))}
              </ul>
            ) : (
              <p className="texto-vazio">Nenhum curso vinculado ao seu perfil ainda.</p>
            )}
          </div>
        </section>

        <section aria-labelledby="titulo-minhas-avaliacoes" className="painel-secao">
          <header className="painel-secao__cabecalho">
            <h2 className="painel-secao__titulo" id="titulo-minhas-avaliacoes">Avaliações</h2>
            <Botao onClick={() => onMudarSecao?.("avaliacoes")} tamanho="pequeno" variante="primario">
              <TbCirclePlus aria-hidden="true" size={18} /> Nova
            </Botao>
          </header>
          <div className="painel-secao__conteudo">
            {minhasAvaliacoes.length > 0 ? (
              <ul className="lista-avaliacoes" role="list">
                {minhasAvaliacoes.map((avaliacao) => (
                  <li className="item-avaliacao" key={avaliacao.id}>
                    <div className="item-avaliacao__info">
                      <span className="item-avaliacao__titulo">{avaliacao.titulo}</span>
                      <span className="item-avaliacao__meta">
                        {[
                          tituloDoCurso(avaliacao),
                          `${avaliacao.totalQuestoes ?? 0} questões`,
                          avaliacao.tempoLimiteMinutos ? `${avaliacao.tempoLimiteMinutos} min` : null
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <Insignia texto={statusDe(avaliacao)} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="texto-vazio">Nenhuma avaliação criada ainda.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
