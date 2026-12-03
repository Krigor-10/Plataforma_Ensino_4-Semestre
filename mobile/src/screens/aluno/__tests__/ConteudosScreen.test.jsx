import { fireEvent, render, screen } from "@testing-library/react-native";
import ConteudosScreen from "../ConteudosScreen.jsx";
import { ROUTES } from "../../../lib/routes.js";

// docs/historico/redesign-mobile/PROMPT-agente-avaliacoes-ajustes-1.md, item 6: o
// titulo grande "Cursos" (e o subtitulo) saem desta tela - so o breadcrumb
// (ScreenIndicator.jsx, fora desta tela) identifica onde o aluno esta.
// Mocka os componentes pesados (video/arquivo/quiz) que esta tela carrega
// no topo do arquivo - nenhum deles chega a renderizar na grade de
// selecao de curso, mas o import sozinho ja arrastaria modulos nativos
// (expo-video, expo-file-system) sem mock no jest.

// mockNavigate/mockRouteParams: prefixo "mock" exigido pelo babel-plugin-
// jest-hoist pra poder referenciar essas variaveis de dentro do factory do
// jest.mock (que e içado pro topo do arquivo). mockRouteParams comeca
// undefined (grade de cursos) - os testes da trilha compacta reatribuem
// antes de renderizar, pra cair direto no curso com `route.params.cursoId`.
const mockNavigate = jest.fn();
let mockRouteParams;

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ addListener: jest.fn(() => jest.fn()), navigate: mockNavigate, setParams: jest.fn() }),
  useRoute: () => ({ params: mockRouteParams })
}));

jest.mock("expo-haptics", () => ({
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Success: "success", Error: "error" },
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve())
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 })
}));

jest.mock("react-native-reanimated", () => {
  const Reanimated = require("react-native-reanimated/mock");
  return { ...Reanimated, useReducedMotion: () => false };
});

jest.mock("../../../components/VisualizadorConteudo.jsx", () => () => null);
jest.mock("../../../components/QuizModal.jsx", () => () => null);
jest.mock("../../../components/RevisaoQuizModal.jsx", () => () => null);
jest.mock("../../../components/ConfirmacaoCompraSheet.jsx", () => () => null);
jest.mock("../../../lib/abrirArquivoSeguro", () => ({ abrirArquivoSeguro: jest.fn() }));

function montarSnapshot() {
  return {
    avaliacoes: [],
    conteudos: [],
    cursos: [{ id: 10, titulo: "Curso Teste" }],
    matriculas: [{ id: 1, cursoId: 10, status: "Aprovada" }],
    modulos: [],
    pagamentos: [],
    progressos: { conteudos: [], modulos: [], cursos: [] }
  };
}

afterEach(() => {
  mockRouteParams = undefined;
  mockNavigate.mockClear();
});

describe("ConteudosScreen - titulo so no breadcrumb", () => {
  test("nao renderiza mais o titulo grande 'Cursos' nem o subtitulo", async () => {
    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={montarSnapshot()} />);

    expect(await screen.findByText("Curso Teste")).toBeTruthy();
    expect(screen.queryByLabelText("Ver catálogo")).toBeNull();
    expect(screen.queryByText("Cursos")).toBeNull();
    expect(screen.queryByText("Escolha um curso para continuar sua trilha")).toBeNull();
  });
});

// Vitrine de "meus cursos" (docs/historico/redesign-mobile/PROMPT-agente-cursos-
// vitrine.md, item "Detalhes"): o painel reaproveita o DetalheCursoSheet do
// Catalogo com a descricao inteira e o botao principal da situacao do
// curso (aqui, "Começar", ja que o snapshot padrao nao tem progresso).
describe("ConteudosScreen - painel de detalhes da vitrine", () => {
  test("'Detalhes' abre o painel com a descrição inteira; o botão da situação fecha o painel e abre a trilha", async () => {
    const descricao = "Descrição completa do curso, com todos os detalhes do conteúdo oferecido.";
    const snapshot = { ...montarSnapshot(), cursos: [{ id: 10, titulo: "Curso Teste", descricao }] };

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    await fireEvent.press(await screen.findByText("Detalhes"));

    expect(await screen.findByText(descricao)).toBeTruthy();

    // O cartao por baixo do painel continua montado com o mesmo rotulo de
    // acao - o botao do painel (renderizado depois, no DOM) e o ultimo.
    const botoesComecar = screen.getAllByLabelText("▶ Começar Curso Teste");
    await fireEvent.press(botoesComecar[botoesComecar.length - 1]);

    expect(await screen.findByLabelText("Voltar para a seleção de cursos")).toBeTruthy();
  });

  // Achado da auditoria de bugs/crashes (docs/auditorias/AUDITORIA-BUGS-
  // CRASH-WEB-MOBILE-2026-11-25.md): se o curso sumir de snapshot.cursos com
  // a matricula ainda ativa (raro, mas acontece se o curso for excluido no
  // backend), tocar em "Detalhes" virava um no-op sem nenhum aviso.
  test("curso sumiu de snapshot.cursos: 'Detalhes' mostra um aviso em vez de nao fazer nada", async () => {
    const snapshot = { ...montarSnapshot(), cursos: [] };

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    await fireEvent.press(await screen.findByText("Detalhes"));

    expect(await screen.findByText("Não foi possível abrir os detalhes deste curso agora.")).toBeTruthy();
  });
});

// Trilha do curso compacta (docs/historico/redesign-mobile/PROMPT-agente-trilha-
// curso-compacta.md) - testes cobrem exatamente a secao "Testes (jest)" do
// prompt. mockRouteParams simula a navegacao com cursoId (ver BuscaScreen.jsx)
// pra cair direto na trilha do curso, sem precisar tocar na grade.
const CURSO_WEB = { id: 10, titulo: "Curso Web Full Stack" };

function montarSnapshotCurso({ avaliacoes = [], conteudos = [], modulos = [], progressoConteudos = [], progressoModulos = [] }) {
  return {
    avaliacoes,
    conteudos,
    cursos: [CURSO_WEB],
    matriculas: [{ id: 1, cursoId: 10, status: "Aprovada" }],
    modulos,
    pagamentos: [],
    progressos: { conteudos: progressoConteudos, modulos: progressoModulos, cursos: [] }
  };
}

function conteudoPdf(id, extra = {}) {
  return { id, cursoId: 10, moduloId: 100, tipoConteudo: 2, titulo: `PDF ${id}`, arquivoUrl: `/storage/arquivo-${id}.pdf`, ...extra };
}

describe("ConteudosScreen - trilha do curso compacta: cabecalho", () => {
  test("'Voltar' solto nao existe mais; botao '‹' volta pra lista; mostra 'N de M modulos' dentro do ScrollView", async () => {
    mockRouteParams = { cursoId: 10 };
    const snapshot = montarSnapshotCurso({
      conteudos: [conteudoPdf(1000)],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }]
    });

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    expect(screen.queryByText("Voltar")).toBeNull();
    expect(screen.getByText(/de 1 módulos/)).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Voltar para a seleção de cursos"));

    expect(await screen.findByText("Curso Web Full Stack")).toBeTruthy();
  });
});

describe("ConteudosScreen - trilha do curso compacta: avaliacao liberada", () => {
  function montarComAvaliacaoLiberada() {
    mockRouteParams = { cursoId: 10 };
    return montarSnapshotCurso({
      avaliacoes: [
        {
          id: 5000,
          cursoId: 10,
          titulo: "Banco ENADE/CQA - Revisão",
          moduloId: null,
          tipoAvaliacao: 2,
          totalQuestoes: 10,
          tentativasRestantes: 2,
          progressoLiberado: true,
          dataAbertura: null,
          dataFechamento: null
        }
      ],
      conteudos: [conteudoPdf(1000)],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }]
    });
  }

  test("renderiza 'Avaliação liberada', o titulo e 'Iniciar'; toque navega pra Avaliacoes com cursoId", async () => {
    const snapshot = montarComAvaliacaoLiberada();

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    expect(screen.getByText("Avaliação liberada")).toBeTruthy();
    expect(screen.getByText("Banco ENADE/CQA - Revisão")).toBeTruthy();
    expect(screen.getByText("Iniciar")).toBeTruthy();
    expect(screen.queryByText(/Etapa concluída/)).toBeNull();

    await fireEvent.press(screen.getByLabelText("Ir para a avaliação Banco ENADE/CQA - Revisão"));

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.AVALIACOES, { cursoId: 10 });
  });
});

describe("ConteudosScreen - trilha do curso compacta: modulo em 1 linha", () => {
  test("modulo concluido mostra ✓ no quadrado e nao mostra 'Progresso da trilha'", async () => {
    mockRouteParams = { cursoId: 10 };
    const snapshot = montarSnapshotCurso({
      conteudos: [conteudoPdf(1000)],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }],
      progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
    });

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    expect(screen.getByTestId("icone-modulo-concluido")).toBeTruthy();
    expect(screen.queryByText("Progresso da trilha")).toBeNull();
    expect(screen.getByLabelText(/1 de 1 concluídos\. Módulo concluído/)).toBeTruthy();
  });

  test("modulo bloqueado mostra 'Conclua o módulo anterior' e nao tem chevron", async () => {
    mockRouteParams = { cursoId: 10 };
    const snapshot = montarSnapshotCurso({
      conteudos: [conteudoPdf(1000), conteudoPdf(1001, { moduloId: 200 })],
      modulos: [
        { id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" },
        { id: 200, cursoId: 10, titulo: "Avançado", dataCriacao: "2026-01-02" }
      ]
    });

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    expect(screen.getByText("Conclua o módulo anterior")).toBeTruthy();
    expect(screen.getByTestId("icone-modulo-bloqueado")).toBeTruthy();
    expect(screen.queryAllByTestId("icone-chevron-modulo")).toHaveLength(1);
  });
});

describe("ConteudosScreen - trilha do curso compacta: linha de conteudo", () => {
  function montarComUmConteudo(tipoConteudo, extra = {}) {
    mockRouteParams = { cursoId: 10 };
    return montarSnapshotCurso({
      conteudos: [conteudoPdf(1000, { tipoConteudo, ...extra })],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }]
    });
  }

  async function abrirModulo() {
    await fireEvent.press(screen.getByLabelText("Fundamentos"));
  }

  test("PDF pendente mostra 'Abrir'", async () => {
    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={montarComUmConteudo(2)} />);
    await abrirModulo();

    expect(screen.getByText("Abrir ›")).toBeTruthy();
  });

  test("texto escrito na plataforma pendente mostra 'Ler' (nao so 'Concluir') - teste do app 27/11", async () => {
    await render(
      <ConteudosScreen
        onRecarregar={jest.fn()}
        onSessionExpired={jest.fn()}
        snapshot={montarComUmConteudo(1, { arquivoUrl: "", corpoTexto: "Bem-vindo ao curso." })}
      />
    );
    await abrirModulo();

    expect(screen.getByText("Ler ›")).toBeTruthy();
    expect(screen.queryByText("Concluir")).toBeNull();
    expect(screen.getByLabelText(/Abrir PDF 1000, Texto/)).toBeTruthy();
  });

  test("texto sem corpo e sem arquivo continua so com 'Concluir'", async () => {
    await render(
      <ConteudosScreen
        onRecarregar={jest.fn()}
        onSessionExpired={jest.fn()}
        snapshot={montarComUmConteudo(1, { arquivoUrl: "", corpoTexto: "" })}
      />
    );
    await abrirModulo();

    expect(screen.getByText("Concluir")).toBeTruthy();
  });

  test("imagem pendente mostra 'Ver'", async () => {
    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={montarComUmConteudo(5)} />);
    await abrirModulo();

    expect(screen.getByText("Ver ›")).toBeTruthy();
  });

  test("video pendente mostra 'Assistir'", async () => {
    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={montarComUmConteudo(3)} />);
    await abrirModulo();

    expect(screen.getByText("Assistir ›")).toBeTruthy();
  });

  test("conteudo concluido mostra 'Rever' e o ✓ no icone, sem a pilula 'Concluído'", async () => {
    const snapshot = montarSnapshotCurso({
      conteudos: [conteudoPdf(1000)],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }],
      progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
    });
    mockRouteParams = { cursoId: 10 };

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);
    await abrirModulo();

    expect(screen.getByText("Rever ›")).toBeTruthy();
    // accessibilityElementsHidden tira o selo da arvore de acessibilidade de
    // proposito (decorativo, "Rever" ja comunica o estado pra leitor de
    // tela) - por isso precisa de includeHiddenElements aqui.
    expect(screen.getByTestId("selo-concluido", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("Concluído")).toBeNull();
  });

  test("quiz enviado com tentativa sobrando conta como concluido no modulo (teste do app 27/11)", async () => {
    mockRouteParams = { cursoId: 10 };
    const snapshot = montarSnapshotCurso({
      avaliacoes: [
        {
          id: 6001,
          cursoId: 10,
          moduloId: 100,
          conteudoDidaticoId: null,
          titulo: "Quiz enviado",
          tipoAvaliacao: 1,
          totalQuestoes: 2,
          tentativasPermitidas: 2,
          tentativasRealizadas: 1,
          tentativasRestantes: 1,
          progressoLiberado: true,
          dataAbertura: null,
          dataFechamento: null
        }
      ],
      conteudos: [conteudoPdf(1000)],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }],
      progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
    });

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);

    expect(screen.getByLabelText(/2 de 2 concluídos/)).toBeTruthy();
  });

  test("quiz disponivel mostra 'Responder'", async () => {
    mockRouteParams = { cursoId: 10 };
    const snapshot = montarSnapshotCurso({
      avaliacoes: [
        {
          id: 6000,
          cursoId: 10,
          moduloId: 100,
          conteudoDidaticoId: null,
          titulo: "Quiz de fixação",
          tipoAvaliacao: 1,
          totalQuestoes: 5,
          tentativasRestantes: 3,
          progressoLiberado: true,
          dataAbertura: null,
          dataFechamento: null
        }
      ],
      modulos: [{ id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" }]
    });

    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);
    await abrirModulo();

    expect(screen.getByText("Responder")).toBeTruthy();
  });
});

// docs/historico/TelaConteudosAlunos/PROMPT-agente-quiz-vinculado-ordem-estrita.md,
// item 4: mesma ordem estrita da web e quiz vinculado com conector "↳".
describe("ConteudosScreen - ordem estrita + quiz vinculado", () => {
  const MODULO = { id: 100, cursoId: 10, titulo: "Fundamentos", dataCriacao: "2026-01-01" };

  function quizVinculadoAoPdf1000(extra = {}) {
    return {
      id: 7000,
      cursoId: 10,
      moduloId: 100,
      conteudoDidaticoId: 1000,
      titulo: "Revisão rápida",
      tipoAvaliacao: 1,
      totalQuestoes: 3,
      tentativasRestantes: 1,
      progressoLiberado: true,
      dataAbertura: null,
      dataFechamento: null,
      ...extra
    };
  }

  async function renderizarModulo(snapshot) {
    mockRouteParams = { cursoId: 10 };
    await render(<ConteudosScreen onRecarregar={jest.fn()} onSessionExpired={jest.fn()} snapshot={snapshot} />);
    await fireEvent.press(screen.getByLabelText("Fundamentos"));
  }

  test("conteudo 1 concluido: quiz vinculado liberado com conector, conteudo 2 espera o quiz", async () => {
    await renderizarModulo(
      montarSnapshotCurso({
        avaliacoes: [quizVinculadoAoPdf1000()],
        conteudos: [conteudoPdf(1000), conteudoPdf(1001)],
        modulos: [MODULO],
        progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
      })
    );

    expect(screen.getByText("↳ Quiz sobre PDF 1000 · 3 questões")).toBeTruthy();
    expect(screen.getByTestId("conector-quiz-vinculado")).toBeTruthy();
    expect(screen.getByText("Responder")).toBeTruthy();
    expect(screen.getByText(/Responda o quiz acima para liberar/)).toBeTruthy();
  });

  // Pendencia de 28/11: 2 quizzes do mesmo conteudo = um traco so (o 1o
  // continua ate o 2o; o ultimo fecha o "L").
  test("dois quizzes vinculados ao mesmo conteudo: traco continuo so no primeiro", async () => {
    await renderizarModulo(
      montarSnapshotCurso({
        avaliacoes: [quizVinculadoAoPdf1000(), quizVinculadoAoPdf1000({ id: 7001, titulo: "Revisão 2" })],
        conteudos: [conteudoPdf(1000), conteudoPdf(1001)],
        modulos: [MODULO],
        progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
      })
    );

    expect(screen.getAllByTestId("conector-quiz-vinculado")).toHaveLength(2);
    expect(screen.getAllByTestId("conector-quiz-vinculado-continua")).toHaveLength(1);
  });

  test("quiz enviado: conteudo 2 libera", async () => {
    await renderizarModulo(
      montarSnapshotCurso({
        avaliacoes: [quizVinculadoAoPdf1000({ tentativasRealizadas: 1, tentativasRestantes: 0 })],
        conteudos: [conteudoPdf(1000), conteudoPdf(1001)],
        modulos: [MODULO],
        progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
      })
    );

    expect(screen.queryByText(/Responda o quiz acima/)).toBeNull();
    expect(screen.getByText("Abrir ›")).toBeTruthy();
  });

  test("conteudo-pai pendente: quiz vinculado fica sem 'Responder'", async () => {
    await renderizarModulo(
      montarSnapshotCurso({
        avaliacoes: [quizVinculadoAoPdf1000()],
        conteudos: [conteudoPdf(1000), conteudoPdf(1001)],
        modulos: [MODULO]
      })
    );

    expect(screen.getByText("↳ Quiz sobre PDF 1000 · 3 questões")).toBeTruthy();
    expect(screen.queryByText("Responder")).toBeNull();
  });

  test("quiz solto continua sem conector nem 'Quiz sobre'", async () => {
    await renderizarModulo(
      montarSnapshotCurso({
        avaliacoes: [quizVinculadoAoPdf1000({ conteudoDidaticoId: null, titulo: "Quiz do módulo" })],
        conteudos: [conteudoPdf(1000)],
        modulos: [MODULO],
        progressoConteudos: [{ conteudoDidaticoId: 1000, percentualConclusao: 100 }]
      })
    );

    expect(screen.queryByTestId("conector-quiz-vinculado")).toBeNull();
    expect(screen.queryByText(/Quiz sobre/)).toBeNull();
    expect(screen.getByText("Quiz · 3 questões · sem nota")).toBeTruthy();
  });
});
