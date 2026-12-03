import { useEffect, useMemo, useRef, useState } from "react";
import {
  TbAlertTriangle,
  TbArrowBackUp,
  TbAward,
  TbBan,
  TbBooks,
  TbCamera,
  TbCertificate,
  TbChevronRight,
  TbCircleCheck,
  TbDotsVertical,
  TbEye,
  TbEyeOff,
  TbInfoCircle,
  TbLock,
  TbLockOpen,
  TbMessageStar,
  TbPencil,
  TbStar,
  TbStarFilled,
  TbTag,
  TbTrophy,
  TbUserCheck,
  TbUsers
} from "react-icons/tb";
import BarraProgresso from "../../components/BarraProgresso.jsx";
import AvaliacoesCursoCoordenador from "../../components/AvaliacoesCursoCoordenador.jsx";
import GavetaLateral from "../../components/GavetaLateral.jsx";
import useFeedbacksCurso from "../../hooks/useFeedbacksCurso.js";
import BlocoProfessoresCurso from "../../components/BlocoProfessoresCurso.jsx";
import Botao from "../../components/Botao.jsx";
import BotaoVoltar from "../../components/BotaoVoltar.jsx";
import CamposAvaliacaoCoordenador from "../../components/CamposAvaliacaoCoordenador.jsx";
import CartaoCursoModulo from "../../components/CartaoCursoModulo.jsx";
import FaixaAcoesCurso from "../../components/FaixaAcoesCurso.jsx";
import MenuAcoes from "../../components/MenuAcoes.jsx";
import SeloSituacaoCurso from "../../components/SeloSituacaoCurso.jsx";
import ModaisModulo from "../../components/ModaisModulo.jsx";
import Modal from "../../components/Modal.jsx";
import ModalPrepararVenda from "../../components/ModalPrepararVenda.jsx";
import NumeroModulo from "../../components/NumeroModulo.jsx";
import { EmptyState, InlineMessage } from "../../components/Primitives.jsx";
import TelaAvaliacaoGestao from "./TelaAvaliacaoGestao.jsx";
import TelaModuloGestao from "./TelaModuloGestao.jsx";
import { useIndicadorRolagemHorizontal } from "../../hooks/useIndicadorRolagemHorizontal.js";
import { useModaisModulo } from "../../hooks/useModaisModulo.js";
import { useProfessoresCurso } from "../../hooks/useProfessoresCurso.js";
import { useToast } from "../../hooks/useToast.jsx";
import { ApiError, apiRequest } from "../../lib/api.js";
import { formatDayMonth, formatGrade, formatMoney, normalizeTipoAvaliacao } from "../../lib/format.js";
import {
  AVALIACAO_COORDENADOR_VAZIA,
  TAMANHO_MAXIMO_TEXTO_AVALIACAO,
  montarAvaliacaoParaEnvio,
  validarAvaliacaoCoordenador
} from "../../lib/avaliacaoCoordenador.js";
import { SITUACAO_CURSO, situacaoDoCurso, textoOrigemConversao } from "../../lib/situacaoCurso.js";

const MODELO_GRATUITO = 1;
const MODELO_PAGO_PACOTE = 2;
const MODELO_ACOMPANHADO = 3;
const TIPO_AVALIACAO_QUIZ = 1;
const STATUS_ARQUIVADO = 3;
const ROTULOS_MODELO_CURSO = { 1: "Gratuito", 2: "Pago", 3: "Acompanhado" };

function ordenarPorCriacao(moduloA, moduloB) {
  const dataA = new Date(moduloA.dataCriacao || 0).getTime();
  const dataB = new Date(moduloB.dataCriacao || 0).getTime();
  return dataA - dataB || Number(moduloA.id) - Number(moduloB.id);
}

/* Tela unica do curso, compartilhada entre Coordenador e Admin (rodada 1:
   "fluxo do coordenador: tela unica do curso"; rodada 2: ajustes de topo/
   abas/breadcrumb/quiz; rodada 3: Admin ganha a mesma tela, ver
   docs/historico/fluxo-coordenador/ e docs/historico/fluxo-admin/). Renderizada por SecaoCursos
   quando ha curso aberto - os modais de editar curso, foto de capa e
   atribuir coordenador continuam la (modaisComuns), SecaoCursos so passa os
   callbacks. `perfil`("Coordenador" default | "Admin") liga as acoes
   exclusivas de cada papel: Admin ganha Editar curso, Foto de capa e
   atribuir Coordenador (docs/historico/fluxo-coordenador/partes/PARTE-2 - titulo e
   descricao viram texto de venda, so o Admin define); Encerrar/Reabrir
   continua so do Coordenador (regra de negocio, nao de UI).
   Admin NAO tem mais "Novo modulo" aqui (ajuste de responsabilidades - a
   trilha de modulos e so do Professor agora, ver
   docs/permissoes/PROMPT-agente-ajuste-responsabilidades-perfis.md); Admin e
   Coordenador continuam editando/excluindo modulo pelo menu ⋮. Busca o
   desempenho do curso aqui dentro (GET /Cursos/{id}/desempenho),
   independente do snapshot global. */
export default function PainelCursoGestao({
  avaliacaoIdSelecionada = null,
  coordenadores = [],
  curso,
  moduloIdSelecionado = null,
  modulos,
  onAlterarFotoCurso,
  onAtribuirCoordenador,
  onDevolverAoProfessor,
  onEditarCurso,
  onEncerrarCurso,
  onNavigate,
  onReabrirCurso,
  onRefresh,
  onSessionExpired,
  onVoltar,
  perfil = "Coordenador",
  professores,
  salvandoCurso
}) {
  const ehAdmin = perfil === "Admin";
  const { mostrarToast } = useToast();
  const [desempenho, setDesempenho] = useState(null);
  const [erroDesempenho, setErroDesempenho] = useState("");
  const [tentativaRecarga, setTentativaRecarga] = useState(0);
  const [menuAbertoId, setMenuAbertoId] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState("modulos");
  const [modalProfessoresAberto, setModalProfessoresAberto] = useState(false);
  const [modalPrepararVendaAberto, setModalPrepararVendaAberto] = useState(false);
  const [revisaoConteudo, setRevisaoConteudo] = useState(null);
  const [carregandoRevisaoConteudo, setCarregandoRevisaoConteudo] = useState(false);
  const [erroRevisaoConteudo, setErroRevisaoConteudo] = useState("");
  const [confirmandoEncerrar, setConfirmandoEncerrar] = useState(false);
  const [confirmandoReabrir, setConfirmandoReabrir] = useState(false);
  const [confirmandoDevolver, setConfirmandoDevolver] = useState(false);
  // Publicacao do Gratuito no catalogo pelo Admin (pacote 7 da auditoria de
  // 26/11): "publicar" ou "despublicar" aguardando confirmacao.
  const [confirmacaoCatalogo, setConfirmacaoCatalogo] = useState(null);
  const [processandoCatalogo, setProcessandoCatalogo] = useState(false);
  // Destaque na Home publica (docs/historico/home-publica): so o Admin. O valor local
  // muda na hora; o curso recarrega em seguida (onRefresh).
  const [destaqueLocal, setDestaqueLocal] = useState(null);
  const [processandoDestaque, setProcessandoDestaque] = useState(false);
  const emDestaque = destaqueLocal ?? Boolean(curso.emDestaque);
  const [motivoDevolucao, setMotivoDevolucao] = useState("");
  // Auditoria de 01/12 (item 6): motivo opcional ao reabrir curso encerrado.
  const [motivoReabertura, setMotivoReabertura] = useState("");
  // Item 1 da auditoria de 28/11: avaliacao opcional do coordenador para o
  // professor, no Encerrar e no Devolver (fica escondida ate pedir).
  const [avaliacaoAberta, setAvaliacaoAberta] = useState(false);
  const [avaliacaoCurso, setAvaliacaoCurso] = useState(AVALIACAO_COORDENADOR_VAZIA);
  const [erroAvaliacaoCurso, setErroAvaliacaoCurso] = useState("");
  const [processandoConfirmacaoCiclo, setProcessandoConfirmacaoCiclo] = useState(false);
  const refAbas = useRef(null);
  const abasTemConteudoEscondido = useIndicadorRolagemHorizontal(refAbas);

  useEffect(() => {
    let ativo = true;
    setErroDesempenho("");

    apiRequest(`/Cursos/${curso.id}/desempenho`)
      .then((dados) => {
        if (ativo) {
          setDesempenho(dados);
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

        setErroDesempenho(err.message || "Não foi possível carregar o desempenho do curso agora.");
      });

    return () => {
      ativo = false;
    };
  }, [curso.id, onSessionExpired, tentativaRecarga]);

  function recarregarDesempenho() {
    setTentativaRecarga((atual) => atual + 1);
  }

  const modulosOrdenados = useMemo(
    () => modulos.filter((modulo) => Number(modulo.cursoId) === Number(curso.id)).slice().sort(ordenarPorCriacao),
    [curso.id, modulos]
  );

  // Quiz vs Prova/Exercicio ligado a modulo (rodada 2, item 5): o bloco do
  // modulo conta/lista so quiz nao arquivado, pra bater com a contagem do
  // Professor (SecaoConteudosProfessor.jsx). Qualquer avaliacao NAO-quiz
  // vinculada a um modulo (Prova/Exercicio) nao pode sumir da tela - entra
  // na aba "Avaliacoes do curso", junto das que ja vem soltas no DTO
  // (avaliacoesSemModulo).
  const modulosComQuizFiltrado = useMemo(() => {
    const mapa = new Map();
    (desempenho?.modulos || []).forEach((moduloDesempenho) => {
      const quizzesNaoArquivados = moduloDesempenho.avaliacoes.filter(
        (avaliacao) => Number(avaliacao.tipoAvaliacao) === TIPO_AVALIACAO_QUIZ && Number(avaliacao.statusPublicacao) !== STATUS_ARQUIVADO
      );
      mapa.set(moduloDesempenho.moduloId, { ...moduloDesempenho, avaliacoes: quizzesNaoArquivados });
    });
    return mapa;
  }, [desempenho]);

  const avaliacoesDoCurso = useMemo(() => {
    const ligadasAModulo = (desempenho?.modulos || []).flatMap((moduloDesempenho) =>
      moduloDesempenho.avaliacoes.filter((avaliacao) => Number(avaliacao.tipoAvaliacao) !== TIPO_AVALIACAO_QUIZ)
    );
    return [...(desempenho?.avaliacoesSemModulo || []), ...ligadasAModulo];
  }, [desempenho]);

  const mostrarAbaAvaliacoes = avaliacoesDoCurso.length > 0;

  const modais = useModaisModulo({
    cursoFixoId: curso.id,
    mostrarToast,
    onSalvo: () => {
      onRefresh?.();
      recarregarDesempenho();
    },
    onSessionExpired
  });

  const professoresCurso = useProfessoresCurso({ cursoId: curso.id, mostrarToast, onRefresh, onSessionExpired, professores });
  // Item 18 (30/11): avaliacoes do coordenador num botao + painel, no lugar
  // do bloco que ficava sempre aberto.
  const { feedbacks: feedbacksCurso, recarregar: recarregarFeedbacks } = useFeedbacksCurso({
    chaveRecarga: `${curso.encerradoEm || ""}|${curso.concluidoPeloProfessorEm || ""}`,
    cursoId: curso.id,
    onSessionExpired
  });

  // Tela do modulo (docs/historico/fluxo-coordenador/PROMPT-agente-modulo-tela-propria.md):
  // a lista de conteudos/quizzes de cada modulo vem de GET /Cursos/{id}/
  // revisao-conteudo (so traz o que esta Publicado, ja com as questoes pro
  // gabarito) - carregada so quando o Admin/Coordenador entra num modulo pela
  // primeira vez (nao no curso inteiro) e reaproveitada enquanto o curso
  // continuar aberto, mesmo trocando de modulo.
  function carregarRevisaoConteudo() {
    setCarregandoRevisaoConteudo(true);
    setErroRevisaoConteudo("");

    apiRequest(`/Cursos/${curso.id}/revisao-conteudo`)
      .then((dados) => setRevisaoConteudo(dados))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }

        setErroRevisaoConteudo(err.message || "Não foi possível carregar o conteúdo do módulo agora.");
      })
      .finally(() => setCarregandoRevisaoConteudo(false));
  }

  useEffect(() => {
    setRevisaoConteudo(null);
    setErroRevisaoConteudo("");
    setCarregandoRevisaoConteudo(false);
  }, [curso.id]);

  useEffect(() => {
    if ((!moduloIdSelecionado && !avaliacaoIdSelecionada) || revisaoConteudo || carregandoRevisaoConteudo || erroRevisaoConteudo) {
      return;
    }

    carregarRevisaoConteudo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduloIdSelecionado, avaliacaoIdSelecionada, revisaoConteudo, carregandoRevisaoConteudo, erroRevisaoConteudo]);

  // moduloId que nao pertence a este curso (ou nao existe mais): volta pra
  // lista de modulos, igual ja acontece com um cursoId invalido em
  // SecaoCursos.jsx.
  useEffect(() => {
    if (!moduloIdSelecionado) {
      return;
    }

    if (modulosOrdenados.some((modulo) => modulo.id === moduloIdSelecionado)) {
      return;
    }

    onNavigate?.(`/app/cursos/${curso.id}`, { replace: true });
  }, [curso.id, moduloIdSelecionado, modulosOrdenados, onNavigate]);

  // avaliacaoId que nao pertence a este curso (ou nao existe mais): volta
  // pro curso, mesma ideia do moduloId acima. So decide depois que o
  // desempenho (fonte de avaliacoesDoCurso) terminou de carregar, senao
  // redireciona sozinho antes da lista chegar.
  useEffect(() => {
    if (!avaliacaoIdSelecionada || !desempenho) {
      return;
    }

    if (avaliacoesDoCurso.some((avaliacao) => avaliacao.avaliacaoId === avaliacaoIdSelecionada)) {
      return;
    }

    onNavigate?.(`/app/cursos/${curso.id}`, { replace: true });
  }, [curso.id, avaliacaoIdSelecionada, avaliacoesDoCurso, desempenho, onNavigate]);

  // Ao entrar na tela da avaliacao, a aba "Avaliacoes do curso" ja fica
  // selecionada no estado - assim, quando o usuario voltar (inclusive apos
  // F5 direto na URL da avaliacao), o curso reaparece com essa aba ativa em
  // vez de "Modulos" (docs/historico/fluxo-coordenador/PROMPT-agente-avaliacao-tela-
  // propria.md, item 2).
  useEffect(() => {
    if (avaliacaoIdSelecionada) {
      setAbaAtiva("avaliacoes");
    }
  }, [avaliacaoIdSelecionada]);

  useEffect(() => {
    if (menuAbertoId === null) {
      return undefined;
    }

    function fechar(event) {
      if (event.type === "keydown" && event.key !== "Escape") {
        return;
      }

      setMenuAbertoId(null);
    }

    document.addEventListener("click", fechar);
    document.addEventListener("keydown", fechar);
    return () => {
      document.removeEventListener("click", fechar);
      document.removeEventListener("keydown", fechar);
    };
  }, [menuAbertoId]);

  function abrirExclusaoModulo(modulo) {
    modais.abrirExclusaoModulo(modulo);
    setMenuAbertoId(null);
  }

  // Encerrar/Reabrir agora passam por confirmacao (PROMPT-agente-confirmacao-
  // encerrar-curso.md) - onEncerrarCurso/onReabrirCurso (SecaoCursos.jsx)
  // nunca rejeitam a promise, ja tratam sucesso/erro com toast proprio
  // (executarAcaoCurso); por isso a janela sempre fecha ao final dos dois
  // casos, sem precisar saber o resultado.
  function limparAvaliacaoCurso() {
    setAvaliacaoAberta(false);
    setAvaliacaoCurso(AVALIACAO_COORDENADOR_VAZIA);
    setErroAvaliacaoCurso("");
  }

  // Valida antes de enviar: com erro, a janela fica aberta e nada se perde.
  function lerAvaliacaoCurso() {
    if (!avaliacaoAberta) {
      return { ok: true, avaliacao: null };
    }
    const erro = validarAvaliacaoCoordenador(avaliacaoCurso);
    setErroAvaliacaoCurso(erro);
    return erro ? { ok: false } : { ok: true, avaliacao: montarAvaliacaoParaEnvio(avaliacaoCurso) };
  }

  async function confirmarEncerramento() {
    const { ok, avaliacao } = lerAvaliacaoCurso();
    if (!ok) {
      return;
    }
    setProcessandoConfirmacaoCiclo(true);
    const sucesso = await onEncerrarCurso(avaliacao);
    setProcessandoConfirmacaoCiclo(false);
    if (sucesso !== false) {
      setConfirmandoEncerrar(false);
      limparAvaliacaoCurso();
    }
  }

  async function confirmarReabertura() {
    setProcessandoConfirmacaoCiclo(true);
    await onReabrirCurso(motivoReabertura.trim());
    setProcessandoConfirmacaoCiclo(false);
    setConfirmandoReabrir(false);
    setMotivoReabertura("");
  }

  async function confirmarDevolucao() {
    const { ok, avaliacao } = lerAvaliacaoCurso();
    if (!ok) {
      return;
    }
    setProcessandoConfirmacaoCiclo(true);
    const sucesso = await onDevolverAoProfessor(motivoDevolucao.trim(), avaliacao);
    setProcessandoConfirmacaoCiclo(false);
    if (sucesso !== false) {
      setConfirmandoDevolver(false);
      setMotivoDevolucao("");
      limparAvaliacaoCurso();
    }
  }

  function fecharConfirmacaoEncerrar() {
    if (processandoConfirmacaoCiclo) {
      return;
    }

    setConfirmandoEncerrar(false);
    limparAvaliacaoCurso();
  }

  function fecharConfirmacaoReabrir() {
    if (processandoConfirmacaoCiclo) {
      return;
    }

    setConfirmandoReabrir(false);
  }

  async function confirmarAcaoCatalogo() {
    const acao = confirmacaoCatalogo;
    if (!acao) {
      return;
    }

    setProcessandoCatalogo(true);
    try {
      await apiRequest(`/Cursos/${curso.id}/venda/${acao}`, { method: "POST" });
      mostrarToast(acao === "publicar" ? "Curso publicado no catálogo." : "Curso tirado do catálogo.", "sucesso");
      setConfirmacaoCatalogo(null);
      onRefresh?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      mostrarToast(err.message || "Não foi possível alterar a publicação agora.", "erro");
    } finally {
      setProcessandoCatalogo(false);
    }
  }

  async function alternarDestaque() {
    const proximo = !emDestaque;
    setProcessandoDestaque(true);
    try {
      await apiRequest(`/Cursos/${curso.id}/destaque`, { method: "PUT", body: JSON.stringify({ emDestaque: proximo }) });
      setDestaqueLocal(proximo);
      mostrarToast(proximo ? "Curso destacado na Home." : "Destaque removido.", "sucesso");
      onRefresh?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      mostrarToast(err.message || "Não foi possível alterar o destaque agora.", "erro");
    } finally {
      setProcessandoDestaque(false);
    }
  }

  function fecharConfirmacaoDevolver() {
    if (processandoConfirmacaoCiclo) {
      return;
    }

    setConfirmandoDevolver(false);
    setMotivoDevolucao("");
    limparAvaliacaoCurso();
  }

  // Campos da avaliacao (so o coordenador avalia; o Admin devolve o Pago so
  // com motivo).
  const secaoAvaliacaoCurso = ehAdmin ? null : avaliacaoAberta ? (
    <div className="campo">
      <p className="campo__rotulo" style={{ marginBottom: "0.25rem" }}>
        Avaliação do curso para o professor (opcional)
      </p>
      <CamposAvaliacaoCoordenador
        desabilitado={processandoConfirmacaoCiclo}
        idPrefixo="ciclo-avaliacao"
        onChange={(novo) => {
          setAvaliacaoCurso(novo);
          setErroAvaliacaoCurso("");
        }}
        valor={avaliacaoCurso}
      />
      {erroAvaliacaoCurso ? <InlineMessage tone="error">{erroAvaliacaoCurso}</InlineMessage> : null}
    </div>
  ) : (
    <Botao
      className="avaliacao-coordenador-toggle linha-icone-texto"
      disabled={processandoConfirmacaoCiclo}
      onClick={() => setAvaliacaoAberta(true)}
      tamanho="pequeno"
      variante="secundario"
    >
      <TbMessageStar aria-hidden="true" size={15} /> Avaliar o curso para o professor (opcional)
    </Botao>
  );

  const ehAcompanhado = Number(curso.modeloCurso) === MODELO_ACOMPANHADO;
  const ehGratuito = Number(curso.modeloCurso) === MODELO_GRATUITO;
  const ehPagoPacote = Number(curso.modeloCurso) === MODELO_PAGO_PACOTE;
  // Pacote 7 da auditoria de 26/11 (decisao D11): so Acompanhado e Gratuito
  // passam pelo encerramento do coordenador; o Pago concluido vai direto ao
  // Admin. Reabrir vale pra qualquer curso encerrado (inclusive pacote
  // convertido) e devolver pra qualquer curso concluido - os dois so fora
  // do catalogo/da venda.
  const temCicloDeEncerramento = ehAcompanhado || ehGratuito;
  const cursoPublicado = Boolean(curso.publicadoParaVendaEm);
  // Teste de fluxos de 27/11: o Admin devolve o Pago (que nao passa pelo
  // coordenador e pode nem ter um); o coordenador, os demais.
  const podeDevolverAoProfessor =
    (!ehAdmin || ehPagoPacote) && Boolean(curso.concluidoPeloProfessorEm) && !curso.encerradoEm && !cursoPublicado;
  const pacoteTravadoNaVenda = cursoPublicado;
  // Round 6 (plano fluxo-venda-cursos): Gratuito encerrado (fora do
  // catalogo) abre a janela pra virar pacote; PagoPacote reabre a mesma
  // janela pra editar preco/descricao e alternar Colocar/Tirar da venda.
  // Pacote 8 (D1): Acompanhado encerrado tambem pode virar Pago ou Gratuito.
  const podeGerenciarVenda =
    ehAdmin &&
    (ehPagoPacote || ((ehGratuito || ehAcompanhado) && Boolean(curso.encerradoEm) && !cursoPublicado));
  // Gratuito no catalogo (decisoes D3/D11): publica depois do encerramento.
  const podePublicarNoCatalogo = ehAdmin && ehGratuito && Boolean(curso.encerradoEm) && !cursoPublicado;
  const podeTirarDoCatalogo = ehAdmin && ehGratuito && cursoPublicado;
  const coordenadorDoCurso = ehAdmin && curso.coordenadorId ? coordenadores.find((coordenador) => coordenador.id === curso.coordenadorId) : null;
  const origemConversao = textoOrigemConversao(curso);
  const rotuloModeloCurso = `${ROTULOS_MODELO_CURSO[Number(curso.modeloCurso)] || "—"}${origemConversao ? ` (${origemConversao})` : ""}`;

  // Cabecalho do curso (docs/historico/TelaConteudosProfessor/PROMPT-agente-cabecalho-
  // curso-5-telas.md, item 2.1): cartao medio + faixa de acoes. As condicoes
  // de cada acao sao as mesmas de antes; muda so o lugar e o peso visual.
  const situacaoCurso = situacaoDoCurso(curso);
  const totalProfessores = professoresCurso.professoresDoCurso.length;
  const textoProfessores = `${totalProfessores} professor${totalProfessores === 1 ? "" : "es"}`;
  const descricaoCartao = ehAdmin
    ? [
        coordenadorDoCurso ? `Coordenação: ${coordenadorDoCurso.nome}` : "Sem coordenação",
        textoProfessores,
        formatMoney(curso.preco),
        curso.codigoRegistro || "Sem código"
      ].join(" · ")
    : [textoProfessores, curso.codigoRegistro || "Sem código", curso.descricao].filter(Boolean).join(" · ");
  const percentualProgressoAlunos = desempenho ? Math.round(Number(desempenho.progressoMedio) || 0) : 0;
  const kpisCurso = [
    { id: "alunos", icone: <TbUsers aria-hidden="true" size={16} />, rotulo: "Alunos", valor: desempenho ? desempenho.totalAlunos : "—" },
    {
      id: "certificados",
      icone: <TbCertificate aria-hidden="true" size={16} />,
      rotulo: "Certificados",
      valor: desempenho ? `${desempenho.certificadosEmitidos} de ${desempenho.totalAlunos}` : "—"
    },
    {
      id: "media",
      icone: <TbAward aria-hidden="true" size={16} />,
      rotulo: "Média",
      valor: desempenho ? formatGrade(desempenho.desempenhoMedio) : "—"
    }
  ];

  const podeEncerrar = !ehAdmin && temCicloDeEncerramento && Boolean(curso.concluidoPeloProfessorEm) && !curso.encerradoEm;
  const podeReabrir = !ehAdmin && Boolean(curso.encerradoEm);
  const faltaCoordenador = ehAdmin && !coordenadorDoCurso;
  // Acoes de ciclo de vida. O botao primario e a 1a visivel marcada
  // `primaria`, nesta ordem: Atribuir coordenador > Encerrar > Publicar no
  // catalogo > Gerenciar venda (Pago). As demais visiveis ficam secundarias.
  const acoesCiclo = [
    faltaCoordenador
      ? {
          chave: "coordenador",
          primaria: true,
          conteudo: (
            <>
              <TbUserCheck aria-hidden="true" size={16} /> Atribuir coordenador
            </>
          ),
          props: { onClick: onAtribuirCoordenador }
        }
      : null,
    podeEncerrar
      ? {
          chave: "encerrar",
          primaria: true,
          conteudo: (
            <>
              <TbLock aria-hidden="true" size={16} /> Encerrar curso
            </>
          ),
          props: { disabled: salvandoCurso, onClick: () => setConfirmandoEncerrar(true) }
        }
      : null,
    podePublicarNoCatalogo
      ? {
          chave: "publicar",
          primaria: true,
          conteudo: (
            <>
              <TbEye aria-hidden="true" size={16} /> Publicar no catálogo
            </>
          ),
          props: { onClick: () => setConfirmacaoCatalogo("publicar") }
        }
      : null,
    podeGerenciarVenda
      ? {
          chave: "venda",
          primaria: ehPagoPacote,
          conteudo: (
            <>
              <TbTag aria-hidden="true" size={16} /> {ehPagoPacote ? "Gerenciar venda" : "Preparar para venda"}
            </>
          ),
          props: { onClick: () => setModalPrepararVendaAberto(true) }
        }
      : null,
    podeDevolverAoProfessor
      ? {
          chave: "devolver",
          conteudo: (
            <>
              <TbArrowBackUp aria-hidden="true" size={16} /> Devolver ao professor
            </>
          ),
          props: { disabled: salvandoCurso, onClick: () => setConfirmandoDevolver(true) }
        }
      : null,
    podeTirarDoCatalogo
      ? {
          chave: "tirar",
          conteudo: (
            <>
              <TbEyeOff aria-hidden="true" size={16} /> Tirar do catálogo
            </>
          ),
          props: { onClick: () => setConfirmacaoCatalogo("despublicar") }
        }
      : null,
    podeReabrir
      ? {
          chave: "reabrir",
          conteudo: (
            <>
              <TbLockOpen aria-hidden="true" size={16} /> Reabrir curso
            </>
          ),
          props: {
            disabled: salvandoCurso || pacoteTravadoNaVenda,
            onClick: () => setConfirmandoReabrir(true),
            title: pacoteTravadoNaVenda ? "Peça ao Admin para tirar o curso da venda/do catálogo antes de reabrir." : undefined
          }
        }
      : null,
    ehAdmin
      ? {
          chave: "destaque",
          conteudo: (
            <>
              {emDestaque ? <TbStarFilled aria-hidden="true" size={16} /> : <TbStar aria-hidden="true" size={16} />}{" "}
              {emDestaque ? "Em destaque na Home" : "Destacar na Home"}
            </>
          ),
          props: {
            "aria-pressed": emDestaque,
            disabled: processandoDestaque,
            onClick: alternarDestaque,
            title: "A Home mostra primeiro os cursos destacados mais recentemente."
          }
        }
      : null
  ].filter(Boolean);
  const acaoPrimaria = acoesCiclo.find((acao) => acao.primaria) || null;
  const botaoPrimario = acaoPrimaria ? (
    <Botao key={acaoPrimaria.chave} tamanho="pequeno" variante="primario" {...acaoPrimaria.props}>
      {acaoPrimaria.conteudo}
    </Botao>
  ) : null;
  const botoesSecundarios = acoesCiclo
    .filter((acao) => acao !== acaoPrimaria)
    .map((acao) => (
      <Botao key={acao.chave} tamanho="pequeno" variante="secundario" {...acao.props}>
        {acao.conteudo}
      </Botao>
    ));
  // Acoes de cadastro no "Mais acoes" (Admin: Editar, Foto | Professores,
  // Coordenador). No Coordenador sobra so Professores, que vira botao direto.
  const itensMaisAcoes = [
    ehAdmin
      ? {
          chave: "editar",
          rotulo: (
            <>
              <TbPencil aria-hidden="true" size={16} /> Editar curso
            </>
          ),
          onSelecionar: onEditarCurso
        }
      : null,
    ehAdmin
      ? {
          chave: "capa",
          rotulo: (
            <>
              <TbCamera aria-hidden="true" size={16} /> Foto de capa
            </>
          ),
          onSelecionar: onAlterarFotoCurso
        }
      : null,
    ehAdmin ? { chave: "divisor", divisor: true } : null,
    {
      chave: "professores",
      rotulo: (
        <>
          <TbUsers aria-hidden="true" size={16} /> Professores ({totalProfessores})
        </>
      ),
      onSelecionar: () => setModalProfessoresAberto(true)
    },
    ehAdmin && !faltaCoordenador
      ? {
          chave: "coordenador-menu",
          rotulo: (
            <>
              <TbUserCheck aria-hidden="true" size={16} /> Coordenador
            </>
          ),
          onSelecionar: onAtribuirCoordenador
        }
      : null
  ].filter(Boolean);

  let dicaProximoPasso = null;
  if (faltaCoordenador) {
    dicaProximoPasso = (
      <>
        <strong>Próximo passo:</strong> atribua um coordenador para o curso seguir.
      </>
    );
  } else if (situacaoCurso === SITUACAO_CURSO.AGUARDANDO_COORDENADOR) {
    dicaProximoPasso = ehAdmin ? (
      "Aguardando o coordenador encerrar o curso."
    ) : (
      <>
        <strong>Próximo passo:</strong> o professor concluiu o curso. Revise e encerre, ou devolva ao professor.
      </>
    );
  } else if (ehAdmin && situacaoCurso === SITUACAO_CURSO.ENCERRADO && ehGratuito) {
    dicaProximoPasso = (
      <>
        <strong>Próximo passo:</strong> o curso foi encerrado. Publique no catálogo ou prepare para venda.
      </>
    );
  } else if (ehAdmin && podeGerenciarVenda && (situacaoCurso === SITUACAO_CURSO.ENCERRADO || situacaoCurso === SITUACAO_CURSO.PRONTO_PARA_PUBLICAR)) {
    dicaProximoPasso = (
      <>
        <strong>Próximo passo:</strong> prepare a venda do curso.
      </>
    );
  }

  // Tela do modulo (Admin/Coordenador) substitui o conteudo normal do curso
  // enquanto houver moduloIdSelecionado - se o id nao pertencer a este curso,
  // o useEffect acima ja disparou a navegacao de volta pra lista de modulos.
  if (moduloIdSelecionado) {
    if (!modulosOrdenados.some((modulo) => modulo.id === moduloIdSelecionado)) {
      return null;
    }

    return (
      <TelaModuloGestao
        curso={curso}
        desempenho={desempenho}
        erroRevisaoConteudo={erroRevisaoConteudo}
        moduloId={moduloIdSelecionado}
        modulosOrdenados={modulosOrdenados}
        onNavigate={onNavigate}
        onTentarNovamenteRevisaoConteudo={carregarRevisaoConteudo}
        revisaoConteudo={revisaoConteudo}
        revisaoConteudoCarregando={carregandoRevisaoConteudo}
      />
    );
  }

  // Tela da avaliacao (Admin/Coordenador) substitui o conteudo normal do
  // curso enquanto houver avaliacaoIdSelecionada - mesma ideia da tela do
  // modulo acima; o useEffect ja disparou a navegacao de volta se o id nao
  // pertencer a este curso (so depois do desempenho carregar).
  if (avaliacaoIdSelecionada) {
    if (desempenho && !avaliacoesDoCurso.some((avaliacao) => avaliacao.avaliacaoId === avaliacaoIdSelecionada)) {
      return null;
    }

    return (
      <TelaAvaliacaoGestao
        avaliacaoId={avaliacaoIdSelecionada}
        avaliacoesDoCurso={avaliacoesDoCurso}
        curso={curso}
        erroRevisaoConteudo={erroRevisaoConteudo}
        onNavigate={onNavigate}
        onTentarNovamenteRevisaoConteudo={carregarRevisaoConteudo}
        revisaoConteudo={revisaoConteudo}
        revisaoConteudoCarregando={carregandoRevisaoConteudo}
      />
    );
  }

  return (
    <div className="conteudos-aluno">
      <BotaoVoltar caminho={`Cursos › ${curso.titulo}`} destino="Cursos" onClick={onVoltar} />

      <CartaoCursoModulo
        curso={{ ...curso, descricao: descricaoCartao }}
        kpis={kpisCurso}
        legendaProgresso={desempenho ? `${percentualProgressoAlunos}% de progresso dos alunos` : "—"}
        percentual={percentualProgressoAlunos}
        rotulo={`Curso · ${rotuloModeloCurso}`}
        seloElemento={<SeloSituacaoCurso curso={curso} visaoCoordenador={!ehAdmin} />}
        variante="medio"
      />

      <FaixaAcoesCurso dica={dicaProximoPasso}>
        {feedbacksCurso.length > 0 ? (
          <AvaliacoesCursoCoordenador
            cursoId={curso.id}
            cursoSubtitulo={[curso.codigoRegistro, rotuloModeloCurso].filter(Boolean).join(" · ")}
            cursoTitulo={curso.titulo}
            feedbacks={feedbacksCurso}
            onAtualizado={recarregarFeedbacks}
            onSessionExpired={onSessionExpired}
          />
        ) : null}
        {botoesSecundarios}
        {botaoPrimario}
        {itensMaisAcoes.length > 1 ? (
          <MenuAcoes itens={itensMaisAcoes} textoBotao="Mais ações" varianteBotao="secundario" />
        ) : itensMaisAcoes.length === 1 ? (
          <Botao onClick={itensMaisAcoes[0].onSelecionar} tamanho="pequeno" variante="secundario">
            {itensMaisAcoes[0].rotulo}
          </Botao>
        ) : null}
      </FaixaAcoesCurso>

      {erroDesempenho ? <InlineMessage tone="error">{erroDesempenho}</InlineMessage> : null}

      <nav
        aria-label="Seções do curso"
        className={`abas-matriculas${abasTemConteudoEscondido ? " abas-matriculas--mais-a-direita" : ""}`}
        ref={refAbas}
        role="tablist"
      >
        <button
          aria-selected={abaAtiva === "modulos"}
          className={`abas-matriculas__aba${abaAtiva === "modulos" ? " abas-matriculas__aba--ativa" : ""}`}
          onClick={() => setAbaAtiva("modulos")}
          role="tab"
          type="button"
        >
          Módulos <span className="abas-matriculas__contagem">{modulosOrdenados.length}</span>
        </button>
        {mostrarAbaAvaliacoes ? (
          <button
            aria-selected={abaAtiva === "avaliacoes"}
            className={`abas-matriculas__aba${abaAtiva === "avaliacoes" ? " abas-matriculas__aba--ativa" : ""}`}
            onClick={() => setAbaAtiva("avaliacoes")}
            role="tab"
            type="button"
          >
            Avaliações do curso <span className="abas-matriculas__contagem">{avaliacoesDoCurso.length}</span>
          </button>
        ) : null}
      </nav>

      {abaAtiva === "modulos" ? (
        <div aria-label="Módulos do curso" role="tabpanel">
          {modulosOrdenados.length === 0 ? (
            <EmptyState
              icone={<TbBooks size={26} />}
              message="Os módulos são criados pelo professor do curso. Quando ele publicar o primeiro, ele aparece aqui com o progresso dos alunos."
              titulo="Nenhum módulo neste curso"
            />
          ) : (
            <div className="atividades-curso__lista-modulos">
              {modulosOrdenados.map((modulo, indice) => {
                const desempenhoModulo = modulosComQuizFiltrado.get(modulo.id) || null;
                const totalConteudos = desempenhoModulo ? desempenhoModulo.materiais.length : modulo.totalConteudos ?? 0;
                const totalQuizzes = desempenhoModulo ? desempenhoModulo.avaliacoes.length : modulo.totalAvaliacoes ?? 0;

                return (
                  <section className="conteudos-modulo conteudos-modulo--gestao conteudos-modulo--cartao" key={modulo.id}>
                    <header className="conteudos-modulo__cabecalho">
                      <h3 className="conteudos-modulo__cabecalho-wrapper">
                        <button
                          className="conteudos-modulo__toggle"
                          onClick={() => onNavigate?.(`/app/cursos/${curso.id}/modulos/${modulo.id}`)}
                          type="button"
                        >
                          <div className="conteudos-modulo__info">
                            <NumeroModulo indice={indice} />
                            <span className="conteudos-modulo__titulo">{modulo.titulo}</span>
                            <span className="conteudos-modulo__contagem">
                              {totalConteudos} conteúdo{totalConteudos === 1 ? "" : "s"} · {totalQuizzes} quiz{totalQuizzes === 1 ? "" : "zes"}
                            </span>
                          </div>
                          <div className="conteudos-modulo__progresso-wrapper" style={{ minWidth: "8rem" }}>
                            {desempenhoModulo ? <BarraProgresso percentual={desempenhoModulo.progressoMedio} /> : <span className="texto-vazio">—</span>}
                          </div>
                          <TbChevronRight aria-hidden="true" className="conteudos-modulo__chevron" size="1.1rem" />
                        </button>
                      </h3>

                      <div className="menu-contexto">
                        <button
                          aria-expanded={menuAbertoId === modulo.id}
                          aria-haspopup="true"
                          aria-label={`Opções para ${modulo.titulo}`}
                          className="menu-contexto__botao"
                          onClick={(event) => {
                            event.stopPropagation();
                            setMenuAbertoId((atual) => (atual === modulo.id ? null : modulo.id));
                          }}
                          type="button"
                        >
                          <TbDotsVertical aria-hidden="true" size={18} />
                        </button>
                        {menuAbertoId === modulo.id ? (
                          <ul className="menu-contexto__lista">
                            <li>
                              <button onClick={() => modais.abrirEdicaoModulo(modulo)} type="button">
                                Editar
                              </button>
                            </li>
                            <li>
                              <button className="menu-item--perigo" onClick={() => abrirExclusaoModulo(modulo)} type="button">
                                Excluir
                              </button>
                            </li>
                          </ul>
                        ) : null}
                      </div>
                    </header>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div aria-label="Avaliações do curso" role="tabpanel">
          <div className="atividades-curso__lista-modulos">
            {avaliacoesDoCurso.map((avaliacao, indice) => (
              <section className="conteudos-modulo conteudos-modulo--cartao" key={`avaliacao-curso-${avaliacao.avaliacaoId}`}>
                <header className="conteudos-modulo__cabecalho">
                  <h3 className="conteudos-modulo__cabecalho-wrapper">
                    <button
                      className="conteudos-modulo__toggle"
                      onClick={() => onNavigate?.(`/app/cursos/${curso.id}/avaliacoes/${avaliacao.avaliacaoId}`)}
                      type="button"
                    >
                      <div className="conteudos-modulo__info">
                        <span aria-hidden="true" className="conteudos-modulo__icone conteudos-modulo__icone--caixa">
                          <TbTrophy size="1.15rem" />
                        </span>
                        <span className="conteudos-modulo__eyebrow">Avaliação {String(indice + 1).padStart(2, "0")}</span>
                        <span className="conteudos-modulo__titulo">{avaliacao.titulo}</span>
                      </div>
                      <span className="atividades-curso__metrica">
                        {normalizeTipoAvaliacao(avaliacao.tipoAvaliacao)} · {avaliacao.totalParticipantes} participante{avaliacao.totalParticipantes === 1 ? "" : "s"}
                      </span>
                      <TbChevronRight aria-hidden="true" className="conteudos-modulo__chevron" size="1.1rem" />
                    </button>
                  </h3>
                </header>
              </section>
            ))}
          </div>
        </div>
      )}

      {modalPrepararVendaAberto ? (
        <ModalPrepararVenda
          curso={curso}
          onAtualizar={onRefresh}
          onFechar={() => setModalPrepararVendaAberto(false)}
          onSalvo={() => {
            mostrarToast("Curso preparado para venda com sucesso.", "sucesso");
            onRefresh?.();
          }}
          onSessionExpired={onSessionExpired}
        />
      ) : null}

      {confirmacaoCatalogo ? (
        <Modal
          onFechar={() => !processandoCatalogo && setConfirmacaoCatalogo(null)}
          titulo={confirmacaoCatalogo === "publicar" ? `Publicar "${curso.titulo}" no catálogo?` : `Tirar "${curso.titulo}" do catálogo?`}
          rodape={
            <footer className="modal-rodape">
              <Botao disabled={processandoCatalogo} onClick={() => setConfirmacaoCatalogo(null)} variante="fantasma">
                Cancelar
              </Botao>
              <Botao disabled={processandoCatalogo} onClick={confirmarAcaoCatalogo} variante={confirmacaoCatalogo === "publicar" ? "primario" : "perigo"}>
                {processandoCatalogo ? "Salvando..." : confirmacaoCatalogo === "publicar" ? "Publicar" : "Tirar do catálogo"}
              </Botao>
            </footer>
          }
        >
          <p className="texto-confirmacao-exclusao">
            {confirmacaoCatalogo === "publicar"
              ? "O curso fica visível no catálogo para novos alunos e o conteúdo fica travado para edição."
              : "O curso some do catálogo para quem ainda não tem inscrição. Quem já tem continua estudando normalmente."}
          </p>
        </Modal>
      ) : null}

      {confirmandoEncerrar ? (
        <Modal
          onFechar={fecharConfirmacaoEncerrar}
          titulo={
            <span className="linha-icone-texto">
              <TbLock aria-hidden="true" size={18} /> Encerrar "{curso.titulo}"?
            </span>
          }
          rodape={
            <footer className="modal-rodape">
              <Botao disabled={processandoConfirmacaoCiclo} onClick={fecharConfirmacaoEncerrar} variante="fantasma">
                Cancelar
              </Botao>
              <Botao disabled={processandoConfirmacaoCiclo} onClick={confirmarEncerramento} variante="primario">
                {processandoConfirmacaoCiclo ? "Encerrando..." : ehAcompanhado ? "Encerrar e emitir certificados" : "Encerrar curso"}
              </Botao>
            </footer>
          }
        >
          <p style={{ color: "var(--cor-texto-suave)" }}>
            {curso.concluidoPeloProfessorEm
              ? `O professor concluiu este curso em ${formatDayMonth(curso.concluidoPeloProfessorEm)}. Confira o que acontece ao encerrar:`
              : "Confira o que acontece ao encerrar:"}
          </p>

          <ul className="lista-consequencias">
            <li className="lista-consequencias__item">
              <TbBan aria-hidden="true" className="lista-consequencias__icone" size={18} />
              <p className="lista-consequencias__texto">
                Sai da home e do catálogo; <strong>nenhum aluno novo</strong> consegue entrar.
              </p>
            </li>

            {ehAcompanhado ? (
              <li className="lista-consequencias__item">
                <TbCertificate aria-hidden="true" className="lista-consequencias__icone" size={18} />
                <p className="lista-consequencias__texto">
                  <strong>Os alunos que cumpriram os requisitos recebem o certificado automaticamente.</strong>
                </p>
              </li>
            ) : (
              <li className="lista-consequencias__item">
                <TbCircleCheck aria-hidden="true" className="lista-consequencias__icone" size={18} />
                <p className="lista-consequencias__texto">
                  {desempenho
                    ? <>Os <strong>{desempenho.totalAlunos} alunos inscritos continuam</strong> estudando e podem pedir o certificado.</>
                    : <>Os <strong>alunos inscritos continuam</strong> estudando e podem pedir o certificado.</>}
                </p>
              </li>
            )}

            <li className="lista-consequencias__item">
              <TbLock aria-hidden="true" className="lista-consequencias__icone" size={18} />
              <p className="lista-consequencias__texto">
                Conteúdos, quizzes e módulos ficam <strong>travados</strong> para edição.
              </p>
            </li>

            {ehGratuito ? (
              // So faz sentido "transformar em pacote pago" pra quem ainda e
              // Gratuito - um PagoPacote reencerrado (veio do fluxo, Admin
              // reabriu/Professor editou/Coordenador reencerra) ja e um
              // pacote, nao tem o que virar.
              <li className="lista-consequencias__item">
                <TbAlertTriangle aria-hidden="true" className="lista-consequencias__icone" size={18} />
                <p className="lista-consequencias__texto">
                  O <strong>Admin é avisado</strong> e pode transformar o curso em pacote pago.
                </p>
              </li>
            ) : null}
          </ul>

          {ehAcompanhado ? (
            <InlineMessage tone="error">
              <TbAlertTriangle aria-hidden="true" size={16} style={{ verticalAlign: "-3px", marginRight: "0.375rem" }} />
              Os certificados emitidos <strong>não são desfeitos</strong>, mesmo se o curso for reaberto.
            </InlineMessage>
          ) : (
            <InlineMessage tone="warning">
              <TbInfoCircle aria-hidden="true" size={16} style={{ verticalAlign: "-3px", marginRight: "0.375rem" }} />
              Dá para <strong>reabrir depois</strong>, enquanto o curso não estiver à venda.
            </InlineMessage>
          )}

          {secaoAvaliacaoCurso}
        </Modal>
      ) : null}

      {confirmandoReabrir ? (
        <Modal
          onFechar={fecharConfirmacaoReabrir}
          titulo={
            <span className="linha-icone-texto">
              <TbLockOpen aria-hidden="true" size={18} /> Reabrir "{curso.titulo}"?
            </span>
          }
          rodape={
            <footer className="modal-rodape">
              <Botao disabled={processandoConfirmacaoCiclo} onClick={fecharConfirmacaoReabrir} variante="fantasma">
                Cancelar
              </Botao>
              <Botao disabled={processandoConfirmacaoCiclo} onClick={confirmarReabertura} variante="primario">
                {processandoConfirmacaoCiclo ? "Reabrindo..." : "Reabrir curso"}
              </Botao>
            </footer>
          }
        >
          <p style={{ color: "var(--cor-texto-suave)", marginBottom: 0 }}>
            O conteúdo volta a ser editável pelo professor e o curso volta a aceitar novos alunos.
            {ehGratuito || ehAcompanhado
              ? " O curso volta para \"Em andamento\" e o professor precisa concluir de novo quando terminar os ajustes."
              : ""}
            {ehAcompanhado ? " Os certificados já emitidos continuam válidos." : ""}
          </p>
          <div className="campo" style={{ marginTop: "var(--espaco-md)" }}>
            <label className="campo__rotulo" htmlFor="reabrir-curso-motivo">Motivo (opcional)</label>
            <textarea
              className="campo__entrada"
              disabled={processandoConfirmacaoCiclo}
              id="reabrir-curso-motivo"
              maxLength={TAMANHO_MAXIMO_TEXTO_AVALIACAO}
              onChange={(event) => setMotivoReabertura(event.target.value)}
              placeholder="O que o professor precisa ajustar?"
              rows={3}
              value={motivoReabertura}
            />
          </div>
        </Modal>
      ) : null}

      {/* Gaveta lateral (pedido de 01/12), igual as "Avaliacoes do curso".
          Clicar no fundo nao fecha: e um formulario, so X, Esc ou Cancelar. */}
      <GavetaLateral
        aberto={confirmandoDevolver}
        fecharAoClicarFora={false}
        onFechar={fecharConfirmacaoDevolver}
        rotuloFechar="Fechar"
        titulo={
          <span className="linha-icone-texto">
            <TbArrowBackUp aria-hidden="true" size={18} /> Devolver "{curso.titulo}" ao professor?
          </span>
        }
        rodape={
          <footer className="modal-rodape">
            <Botao disabled={processandoConfirmacaoCiclo} onClick={fecharConfirmacaoDevolver} variante="fantasma">
              Cancelar
            </Botao>
            <Botao disabled={processandoConfirmacaoCiclo} onClick={confirmarDevolucao} variante="primario">
              {processandoConfirmacaoCiclo ? "Devolvendo..." : "Devolver ao professor"}
            </Botao>
          </footer>
        }
      >
        <p style={{ color: "var(--cor-texto-suave)" }}>
          O curso volta para "Em andamento", a edição é destravada e o professor é avisado. Ele precisa concluir de novo quando terminar os ajustes.
        </p>
        <div className="campo">
          <label className="campo__rotulo" htmlFor="devolver-curso-motivo">Motivo (opcional)</label>
          <textarea
            className="campo__entrada"
            disabled={processandoConfirmacaoCiclo}
            id="devolver-curso-motivo"
            maxLength={TAMANHO_MAXIMO_TEXTO_AVALIACAO}
            onChange={(event) => setMotivoDevolucao(event.target.value)}
            placeholder="O que precisa ser ajustado antes de concluir de novo?"
            rows={3}
            value={motivoDevolucao}
          />
        </div>
        {secaoAvaliacaoCurso}
      </GavetaLateral>

      {modalProfessoresAberto ? (
        <Modal
          onFechar={() => setModalProfessoresAberto(false)}
          titulo={`Professores de ${curso.titulo}`}
          rodape={
            <footer className="modal-rodape">
              <Botao onClick={() => setModalProfessoresAberto(false)} variante="secundario">
                Fechar
              </Botao>
            </footer>
          }
        >
          <BlocoProfessoresCurso confirmarDesvinculo titulo={`Professores de ${curso.titulo}`} {...professoresCurso} />
        </Modal>
      ) : null}

      <ModaisModulo
        bloqueioExclusao={modais.bloqueioExclusao}
        cursoFixo={{ titulo: curso.titulo }}
        dadosFormulario={modais.dadosFormulario}
        formularioAberto={modais.formularioAberto}
        mensagemExclusao={modais.mensagemExclusao}
        mensagemFormulario={modais.mensagemFormulario}
        moduloEmEdicaoId={modais.moduloEmEdicaoId}
        moduloParaExcluir={modais.moduloParaExcluir}
        onConfirmarExclusao={modais.confirmarExclusao}
        onFecharExclusao={modais.fecharExclusaoModulo}
        onFecharFormulario={modais.fecharFormulario}
        onSalvarModulo={modais.salvarModulo}
        salvando={modais.salvando}
        setDadosFormulario={modais.setDadosFormulario}
      />
    </div>
  );
}
