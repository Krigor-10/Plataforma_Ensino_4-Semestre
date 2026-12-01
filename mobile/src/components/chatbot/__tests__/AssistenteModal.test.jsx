import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import AssistenteModal from "../AssistenteModal.jsx";
import AtalhoAssistente from "../AtalhoAssistente.jsx";
import { AssistenteProvider } from "../AssistenteContexto.jsx";
import { apiRequest } from "../../../lib/api.js";
import { ROUTES } from "../../../lib/routes.js";

jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("../../../lib/api.js", () => {
  const { ApiError } = jest.requireActual("../../../../../shared/apiClient.js");
  return { apiRequest: jest.fn(), ApiError };
});

const CHAMADO = {
  id: 15,
  resumo: "Não consigo ver o certificado",
  cursoTitulo: "Curso Web",
  status: 2,
  atualizadoEm: "2026-11-27T10:00:00Z",
  resolvidoEm: null,
  mensagens: [
    { id: 1, autorId: 7, autorNome: "Aluna", texto: "Não consigo ver o certificado" },
    { id: 2, autorId: 1, autorNome: "Equipe CodeRyse", texto: "Já liberamos, confira de novo." }
  ]
};

function rotear(respostas) {
  apiRequest.mockImplementation((rota, opcoes) => {
    for (const [prefixo, valor] of respostas) {
      if (rota.startsWith(prefixo) && (!valor.metodo || valor.metodo === (opcoes?.method || "GET"))) {
        return typeof valor.resposta === "function" ? valor.resposta(rota, opcoes) : Promise.resolve(valor.resposta);
      }
    }
    return Promise.resolve(null);
  });
}

async function renderizar(props = {}) {
  const onIrPara = jest.fn();
  await render(
    <AssistenteModal obterContexto={() => ({ tela: "avaliacoes", cursoId: null, cursoTitulo: null })} onFechar={jest.fn()} onIrPara={onIrPara} usuarioId={7} visivel {...props} />
  );
  return { onIrPara };
}

// Fase 3 do chatbot (docs/chatbot/fases/FASE-3-mobile-chat-aluno.md).
describe("AssistenteModal", () => {
  beforeEach(() => apiRequest.mockReset());

  test("primeira vez mostra boas-vindas com o aviso de 90 dias", async () => {
    rotear([["/Chatbot/conversas/atual", { resposta: null }]]);
    await renderizar();
    expect(await screen.findByText(/Eu sou o Assistente CodeRyse/)).toBeTruthy();
    expect(screen.getByText(/registradas por 90 dias/)).toBeTruthy();
  });

  test("envia a pergunta com o contexto da tela e o botão 'Ir para…' abre a aba do app", async () => {
    rotear([
      ["/Chatbot/conversas/atual", { resposta: null }],
      [
        "/Chatbot/mensagens?stream=false",
        { resposta: { conversaId: 3, mensagemId: 9, texto: "A **Prova final** está bloqueada.", acoes: [{ rota: "conteudos", rotulo: "Ir para o Módulo 3" }] } }
      ]
    ]);
    const { onIrPara } = await renderizar();
    await screen.findByText(/Eu sou o Assistente CodeRyse/);

    await fireEvent.changeText(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Por que não consigo fazer a prova?");
    await fireEvent.press(screen.getByLabelText("Enviar pergunta"));

    expect(await screen.findByText("Prova final")).toBeTruthy();
    const chamada = apiRequest.mock.calls.find(([rota]) => rota.startsWith("/Chatbot/mensagens"));
    expect(JSON.parse(chamada[1].body)).toEqual({ texto: "Por que não consigo fazer a prova?", conversaId: null, contexto: { tela: "avaliacoes", cursoId: null, cursoTitulo: null } });

    await fireEvent.press(screen.getByLabelText("Ir para o Módulo 3"));
    expect(onIrPara).toHaveBeenCalledWith(ROUTES.CONTEUDOS);
    expect(screen.getByLabelText("Resposta útil")).toBeTruthy();
  });

  test("chat desligado mostra o aviso e trava o envio", async () => {
    const { ApiError } = jest.requireActual("../../../../../shared/apiClient.js");
    rotear([
      ["/Chatbot/conversas/atual", { resposta: null }],
      ["/Chatbot/mensagens", { resposta: () => Promise.reject(new ApiError("O assistente está desligado no momento.", 503, "desligado")) }]
    ]);
    await renderizar();
    await screen.findByText(/Eu sou o Assistente CodeRyse/);

    await fireEvent.changeText(screen.getByLabelText("Pergunta para o Assistente CodeRyse"), "Oi");
    await fireEvent.press(screen.getByLabelText("Enviar pergunta"));

    expect(await screen.findByText("O assistente está desligado no momento.")).toBeTruthy();
    expect(screen.getByLabelText("Pergunta para o Assistente CodeRyse").props.editable).toBe(false);
  });

  test("'Falar com o suporte' abre o chamado e mostra em Meus chamados", async () => {
    rotear([
      ["/Chatbot/conversas/atual", { resposta: { id: 3, mensagens: [{ id: 5, papel: 1, texto: "Meu certificado sumiu", acoes: [] }] } }],
      ["/Chamados/meus", { resposta: [CHAMADO] }],
      ["/Chamados", { metodo: "POST", resposta: CHAMADO }]
    ]);
    await renderizar();
    await screen.findByText("Meu certificado sumiu");

    await fireEvent.press(screen.getByText("Falar com o suporte"));
    expect(screen.getByLabelText("Descreva sua dúvida ou problema").props.value).toBe("Meu certificado sumiu");
    // 30/11: o assunto e obrigatorio e decide quem responde.
    await fireEvent.press(screen.getByLabelText("Certificado"));
    expect(screen.getByText("Quem responde é a administração da plataforma.")).toBeTruthy();
    await fireEvent.press(screen.getByText("Abrir chamado"));

    expect(await screen.findByText("Já liberamos, confira de novo.")).toBeTruthy();
    const criacao = apiRequest.mock.calls.find(([rota, opcoes]) => rota === "/Chamados" && opcoes?.method === "POST");
    expect(JSON.parse(criacao[1].body)).toEqual({ texto: "Meu certificado sumiu", assunto: 3, cursoId: null, conversaId: 3 });
  });

  test("'Novo chamado' em Meus chamados abre o formulario na aba e mostra o assunto na lista", async () => {
    rotear([
      ["/Chatbot/conversas/atual", { resposta: null }],
      ["/Chamados/meus", { resposta: [{ ...CHAMADO, assunto: 2, cursoTitulo: null }] }],
      ["/Chamados", { metodo: "POST", resposta: { ...CHAMADO, id: 77, assunto: 4, cursoTitulo: null } }]
    ]);
    await renderizar();

    await fireEvent.press(screen.getByText("Meus chamados"));
    expect(await screen.findByText("1 chamado")).toBeTruthy();
    expect(screen.getByText("Pagamento")).toBeTruthy();

    await fireEvent.press(screen.getByText("+ Novo chamado"));
    await fireEvent.press(screen.getByLabelText("Conta e acesso"));
    await fireEvent.changeText(screen.getByLabelText("Descreva sua dúvida ou problema"), "Nao consigo trocar a senha");
    await fireEvent.press(screen.getByText("Abrir chamado"));

    await waitFor(() => expect(apiRequest.mock.calls.some(([rota, opcoes]) => rota === "/Chamados" && opcoes?.method === "POST")).toBe(true));
    const criacao = apiRequest.mock.calls.find(([rota, opcoes]) => rota === "/Chamados" && opcoes?.method === "POST");
    expect(JSON.parse(criacao[1].body)).toEqual({ texto: "Nao consigo trocar a senha", assunto: 4, cursoId: null, conversaId: null });
    // O chamado criado abre direto (detalhe com "Voltar para Meus chamados").
    expect(await screen.findByLabelText("Voltar para Meus chamados")).toBeTruthy();
  });

  test("notificacao de chamado abre direto o chamado; resolvido ha pouco pode reabrir", async () => {
    const resolvido = { ...CHAMADO, status: 3, resolvidoEm: new Date().toISOString() };
    rotear([
      ["/Chatbot/conversas/atual", { resposta: null }],
      ["/Chamados/meus", { resposta: [resolvido] }],
      ["/Chamados/15/reabrir", { metodo: "POST", resposta: null }]
    ]);
    const onChamadoInicialConsumido = jest.fn();
    await renderizar({ chamadoInicialId: 15, onChamadoInicialConsumido });

    expect(await screen.findByText("Já liberamos, confira de novo.")).toBeTruthy();
    expect(onChamadoInicialConsumido).toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Reabrir"));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/Chamados/15/reabrir", { method: "POST" }));
  });
});

describe("AtalhoAssistente", () => {
  test("sem o provider nao aparece; com ele, envia a pergunta pronta", async () => {
    const { rerender } = await render(<AtalhoAssistente pergunta="Por que nao consigo?" />);
    expect(screen.queryByText(/Pergunte ao assistente/)).toBeNull();

    const perguntar = jest.fn();
    await rerender(
      <AssistenteProvider value={{ perguntar, abrirChamado: jest.fn() }}>
        <AtalhoAssistente pergunta="Por que nao consigo?" />
      </AssistenteProvider>
    );
    await fireEvent.press(screen.getByText(/Pergunte ao assistente/));
    expect(perguntar).toHaveBeenCalledWith("Por que nao consigo?");
  });
});
