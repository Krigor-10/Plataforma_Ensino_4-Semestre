/* Termos de Uso e Politica de Privacidade da CodeRyse (docs/termos/RASCUNHO-
   termos-e-privacidade-v1.md, aprovado pelo usuario em 02/12/2026).

   VERSAO_TERMOS precisa ser igual a TermosVigentes.Versao no servidor
   (Common/TermosVigentes.cs). Usado pelo site (frontend/src/data/termos.js) e pelo app do celular. Ao mudar o texto, suba as duas: todo mundo
   aceita de novo no proximo acesso. VIGENTE_DESDE e a data em que a versao
   foi publicada em producao.

   Texto em blocos simples para a pagina /termos e /privacidade:
   - "p": paragrafo; "lista": itens; "aviso": caixa de destaque;
   - "tabela": cabecalho + linhas.
   **negrito** vira <strong> no site (TextoComNegrito.jsx) e <Text> em negrito no app. */

export const VERSAO_TERMOS = "1.0";
export const VIGENTE_DESDE = "02/12/2026";
export const SITE_PRODUCAO = "https://app-coderyse-academy.azurewebsites.net";
export const EMAIL_CONTATO = "krigor.nasare@aluno.unip.br";

export const TERMOS_DE_USO = {
  rota: "/termos",
  titulo: "Termos de Uso",
  secoes: [
    {
      id: "quem-somos",
      titulo: "1. Quem somos",
      blocos: [
        {
          tipo: "p",
          texto: `A CodeRyse Academy ("CodeRyse", "plataforma") é uma plataforma de cursos on-line de tecnologia, desenvolvida como projeto acadêmico pela equipe **CodeRyse**. Funciona no site **${SITE_PRODUCAO}**, no aplicativo Android e no aplicativo para computador (Windows).`
        }
      ]
    },
    {
      id: "aceite",
      titulo: "2. Aceite",
      blocos: [
        {
          tipo: "p",
          texto:
            "Ao criar uma conta ou usar a plataforma, você declara que leu e aceita estes Termos e a Política de Privacidade. Se não concordar, não use a plataforma. Quando estes Termos mudarem, avisaremos e pediremos um novo aceite no seu próximo acesso."
        }
      ]
    },
    {
      id: "conta-e-acesso",
      titulo: "3. Conta e acesso",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "Para estudar é preciso criar uma conta com dados verdadeiros (nome, e-mail, CPF, telefone e endereço).",
            "Você é responsável por guardar sua senha e por tudo o que for feito com a sua conta. No aplicativo, você pode ativar a entrada por biometria do próprio celular.",
            "Menores de 18 anos podem estudar na CodeRyse com a autorização de um dos pais ou do responsável legal, que aceita estes Termos em nome do menor.",
            "Contas de professor, coordenador e administrador são criadas pela equipe da CodeRyse.",
            "Podemos inativar uma conta que viole estes Termos. O motivo fica registrado."
          ]
        }
      ]
    },
    {
      id: "cursos-e-pagamentos",
      titulo: "4. Cursos, compras e pagamentos",
      blocos: [
        {
          tipo: "lista",
          itens: ["Os cursos podem ser **gratuitos**, **pagos** ou **com acompanhamento** (de um professor e um coordenador)."]
        },
        {
          tipo: "aviso",
          texto:
            "**Ambiente de demonstração:** os pagamentos da CodeRyse são simulados. Nenhum valor é cobrado de verdade, e a plataforma não pede nem guarda dados de cartão."
        },
        {
          tipo: "lista",
          itens: [
            "Pix e cartão liberam o curso na hora.",
            "O boleto fica pendente até a confirmação simulada e vence em 3 dias.",
            "Quando o aluno não atinge a nota mínima numa avaliação, pode comprar uma tentativa extra, também simulada, com o preço mostrado antes da compra.",
            "O acesso ao curso comprado continua enquanto o curso estiver disponível na plataforma."
          ]
        }
      ]
    },
    {
      id: "certificados",
      titulo: "5. Certificados",
      blocos: [
        {
          tipo: "p",
          texto:
            "O certificado é emitido automaticamente quando o aluno conclui o curso e cumpre as regras de aprovação. Ele tem um código que qualquer pessoa pode conferir na página pública de verificação. A CodeRyse pode revogar um certificado emitido por erro ou fraude."
        }
      ]
    },
    {
      id: "uso-correto",
      titulo: "6. Uso correto",
      blocos: [
        { tipo: "p", texto: "Você se compromete a não:" },
        {
          tipo: "lista",
          itens: [
            "compartilhar sua conta ou o conteúdo dos cursos fora da plataforma sem autorização;",
            "tentar burlar avaliações, limites de tentativas ou a segurança do sistema;",
            "enviar conteúdo ilegal, ofensivo ou que viole direitos de terceiros (em chamados, no assistente ou nos materiais, no caso de professores)."
          ]
        }
      ]
    },
    {
      id: "inteligencia-artificial",
      titulo: "7. Inteligência artificial",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "**Assistente CodeRyse:** um assistente com inteligência artificial ajuda com dúvidas sobre a plataforma e sobre o seu progresso. As respostas podem conter erros. Na dúvida, abra um chamado.",
            "**Questões geradas com IA:** professores podem gerar questões a partir do material do curso. As questões são revisadas pelo professor antes de chegar aos alunos."
          ]
        }
      ]
    },
    {
      id: "propriedade-intelectual",
      titulo: "8. Conteúdo e propriedade intelectual",
      blocos: [
        {
          tipo: "p",
          texto:
            "Os materiais, vídeos, questões e a marca CodeRyse pertencem à CodeRyse ou aos professores que os produziram. O acesso é pessoal e para estudo; não pode ser revendido nem republicado."
        }
      ]
    },
    {
      id: "disponibilidade",
      titulo: "9. Disponibilidade",
      blocos: [
        {
          tipo: "p",
          texto:
            "A plataforma pode passar por manutenção ou ficar fora do ar. Por ser um projeto acadêmico, não garantimos funcionamento ininterrupto."
        }
      ]
    },
    {
      id: "contato",
      titulo: "10. Contato",
      blocos: [
        {
          tipo: "p",
          texto: `Dúvidas sobre estes Termos: abra um chamado na plataforma (assunto "Conta e acesso") ou escreva para **${EMAIL_CONTATO}**.`
        }
      ]
    }
  ]
};

export const POLITICA_DE_PRIVACIDADE = {
  rota: "/privacidade",
  titulo: "Política de Privacidade",
  introducao:
    "Esta Política explica quais dados pessoais a CodeRyse trata, para quê, com quem compartilha e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).",
  secoes: [
    {
      id: "controlador",
      titulo: "1. Controlador e contato",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "**Controlador:** CodeRyse Academy, mantida pela equipe **CodeRyse**.",
            `**Encarregado (DPO) / contato de privacidade:** equipe **CodeRyse** — **${EMAIL_CONTATO}**, ou por chamado na plataforma (assunto "Conta e acesso").`
          ]
        }
      ]
    },
    {
      id: "dados-coletados",
      titulo: "2. Dados que coletamos",
      blocos: [
        {
          tipo: "tabela",
          cabecalho: ["Dado", "Quando", "Para quê"],
          linhas: [
            ["Nome, e-mail, CPF e telefone", "No cadastro", "Identificar você, criar e proteger a conta, emitir o certificado no seu nome, entrar em contato"],
            ["Endereço (CEP, rua, número, bairro, cidade e estado)", "No cadastro", "Manter o cadastro completo do aluno, exigido pela instituição para emitir documentos acadêmicos"],
            ["Senha", "No cadastro", "Acesso à conta. Guardamos só uma versão protegida (hash BCrypt), nunca a senha em si"],
            ["Cursos, compras e pagamentos simulados", "Ao usar a plataforma", "Liberar o acesso e mostrar seu histórico"],
            ["Progresso, respostas, notas, tentativas e certificados", "Ao estudar", "Acompanhar sua trilha, calcular conclusão e XP, emitir e verificar certificados"],
            ["Mensagens com o Assistente CodeRyse e chamados de suporte", "Quando você usa", "Responder às suas dúvidas e atender seus pedidos"],
            ["Aceite destes Termos (data e versão)", "No cadastro e no primeiro acesso", "Comprovar o aceite"],
            ["Registros técnicos (data, rota acessada, erros)", "Ao usar a plataforma", "Segurança, prevenção de abuso e correção de falhas"]
          ]
        },
        { tipo: "p", texto: "**Não coletamos:**" },
        {
          tipo: "lista",
          itens: [
            "dados de cartão;",
            "localização;",
            "sua biometria. A entrada por biometria no app é feita pelo próprio celular, e a CodeRyse só recebe a confirmação."
          ]
        },
        {
          tipo: "p",
          texto:
            "**Não usamos** cookies de rastreamento nem de publicidade. O site guarda a sessão no próprio navegador e ela some ao fechar a aba. O app guarda a sessão no armazenamento seguro do celular."
        }
      ]
    },
    {
      id: "bases-legais",
      titulo: "3. Bases legais (LGPD, art. 7º)",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "**Execução de contrato:** criar a conta, liberar cursos, registrar progresso e emitir certificados.",
            "**Cumprimento de obrigação legal ou regulatória:** guarda de registros, quando exigida.",
            "**Legítimo interesse:** segurança, prevenção de fraude, melhoria da plataforma e suporte.",
            "**Consentimento:** aceite destes Termos e uso do Assistente CodeRyse."
          ]
        }
      ]
    },
    {
      id: "compartilhamento",
      titulo: "4. Com quem compartilhamos",
      blocos: [
        { tipo: "p", texto: "Não vendemos dados. Compartilhamos só com os serviços necessários para a plataforma funcionar:" },
        {
          tipo: "lista",
          itens: [
            "**Microsoft Azure:** hospedagem do site e da API, banco de dados e arquivos dos cursos.",
            "**Anthropic (Claude):** o Assistente CodeRyse envia a sua pergunta e os dados necessários para respondê-la (por exemplo, seus cursos e seu progresso).",
            "**Google (Gemini):** a geração de questões com IA envia o texto do **material do curso**, sem dados de alunos.",
            "**Sentry:** relatórios de erro do aplicativo Android, para corrigir falhas.",
            "**Serviço de e-mail:** envio de mensagens como a recuperação de senha.",
            "**Professores e coordenadores** do curso veem o seu progresso e as suas notas nesse curso, e o administrador vê os dados da conta, para acompanhar e dar suporte.",
            "**Autoridades**, quando houver obrigação legal ou ordem judicial."
          ]
        },
        {
          tipo: "p",
          texto: "Alguns desses serviços podem processar dados fora do Brasil, com as garantias previstas na LGPD (art. 33)."
        }
      ]
    },
    {
      id: "retencao",
      titulo: "5. Por quanto tempo guardamos",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "**Dados da conta, progresso e certificados:** enquanto a conta existir e pelo tempo necessário para comprovar certificados emitidos.",
            "**Conversas com o Assistente CodeRyse:** apagadas automaticamente após **90 dias**.",
            "**Sessão de acesso:** expira após 20 minutos sem renovação; a renovação automática dura até 30 dias.",
            "**Pedidos de exclusão:** atendidos conforme o item 7, guardando só o que a lei exigir."
          ]
        }
      ]
    },
    {
      id: "seguranca",
      titulo: "6. Segurança",
      blocos: [
        {
          tipo: "lista",
          itens: [
            "Conexão sempre criptografada (HTTPS, TLS 1.2 ou superior).",
            "Senha protegida com hash.",
            "Acesso por perfil: cada pessoa vê só o que o seu papel permite.",
            "Limite de tentativas de login.",
            "Contas inativadas perdem o acesso na hora."
          ]
        }
      ]
    },
    {
      id: "direitos",
      titulo: "7. Seus direitos (LGPD, art. 18)",
      blocos: [
        { tipo: "p", texto: "Você pode pedir:" },
        {
          tipo: "lista",
          itens: [
            "confirmação e **acesso** aos seus dados;",
            "**correção** de dados incompletos ou errados;",
            "**anonimização, bloqueio ou exclusão** de dados desnecessários;",
            "**portabilidade**;",
            "informação sobre com quem compartilhamos;",
            "**revogação do consentimento**."
          ]
        },
        {
          tipo: "p",
          texto: `**Como pedir:** abra um chamado na plataforma com o assunto **"Conta e acesso"** ou escreva para **${EMAIL_CONTATO}**. Respondemos em até **15 dias**. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).`
        }
      ]
    },
    {
      id: "menores",
      titulo: "8. Menores de idade",
      blocos: [
        {
          tipo: "p",
          texto:
            "A plataforma aceita alunos menores de 18 anos, desde que um dos pais ou o responsável legal autorize o cadastro e aceite estes Termos e esta Política em nome do menor (LGPD, art. 14)."
        },
        {
          tipo: "lista",
          itens: [
            "Os dados de crianças e adolescentes são tratados no seu melhor interesse e só para as finalidades descritas nesta Política: estudar, acompanhar o progresso e emitir certificados.",
            "A CodeRyse não usa esses dados para publicidade nem para criar perfis comerciais.",
            "Os pais ou o responsável podem pedir acesso, correção ou exclusão dos dados do menor, como descrito no item 7."
          ]
        }
      ]
    },
    {
      id: "mudancas",
      titulo: "9. Mudanças nesta Política",
      blocos: [
        {
          tipo: "p",
          texto:
            "Quando esta Política mudar, a versão e a data no topo serão atualizadas, e pediremos um novo aceite no seu próximo acesso."
        }
      ]
    }
  ]
};

/* Resumo da janela de aceite (site e app): 4 pontos que mais importam. */
export const RESUMO_ACEITE = [
  "Os pagamentos são **simulados**: nenhum valor é cobrado e não pedimos dados de cartão.",
  "Usamos seus dados para liberar cursos, acompanhar seu progresso e emitir certificados. Não vendemos dados.",
  "O Assistente CodeRyse usa inteligência artificial; as conversas são apagadas após 90 dias.",
  'Para acessar, corrigir ou excluir seus dados, abra um chamado com o assunto "Conta e acesso".'
];

export const TEXTO_CAIXA_ACEITE = "Li e aceito os Termos de Uso e a Política de Privacidade.";
export const TEXTO_CAIXA_ACEITE_MENOR =
  "Se eu for menor de 18 anos, tenho a autorização de um dos meus pais ou do meu responsável.";
export const MENSAGEM_ACEITE_OBRIGATORIO = "Para concluir o cadastro, aceite os Termos de Uso e a Política de Privacidade.";

/* Divide "texto com **negrito**" em pedacos [{ texto, negrito }] - o site e o
   app desenham cada pedaco do seu jeito. */
export function dividirNegrito(texto) {
  return String(texto ?? "")
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((pedaco) =>
      pedaco.startsWith("**") && pedaco.endsWith("**")
        ? { texto: pedaco.slice(2, -2), negrito: true }
        : { texto: pedaco, negrito: false }
    );
}

/* Precisa aceitar? true so quando o servidor disse que ha aceite pendente
   (sessao de login/refresh antiga, sem o campo, nao abre a janela). */
export function termosPendentes(usuario) {
  return usuario?.termosPendentes === true;
}
