# Estudo de viabilidade: Assistente CodeRyse na Home pública (30/11/2026)

Pendência 14 (urgente). O pedido é colocar o assistente na tela inicial do site, no catálogo onde o visitante se inscreve nos cursos. Este arquivo é só o estudo: nenhum código foi alterado.

## Resposta curta

**É viável.** O assistente não pode ser o mesmo de hoje, ligado direto: ele precisa de um **"modo visitante"** próprio, com regras, limites e orçamento separados. O trabalho fica em torno de 1 dia, entre servidor, site e testes. O app do celular não entra, porque ele já abre na tela de login.

## Como o assistente funciona hoje

- Rota `POST /api/v1/Chatbot/mensagens`, **só para aluno logado** (`[Authorize(Roles = "Aluno")]`).
- Limites:
  - 30 perguntas por hora e 100 por dia, por aluno;
  - 1.000 caracteres por pergunta;
  - teto de gasto mensal de US$ 20, que o Admin altera.
- Modelo Claude Haiku 5.5, com a base de conhecimento `docs/chatbot/BASE-conhecimento-suporte.md`.
- Ferramentas que **leem dados do próprio aluno**: `meus_cursos`, `progresso_do_curso`, `situacao_avaliacoes`, `situacao_certificado` e `meus_pagamentos`. A única que só usa dados públicos é `buscar_no_catalogo`.
- Cada conversa fica gravada no banco, ligada ao aluno (`ConversaChatbot.AlunoId`), e tem a aba "Meus chamados".
- **Custo medido no banco local:** US$ 0,00068 por resposta, em média de 52 respostas, ou cerca de R$ 0,004. A resposta mais cara saiu US$ 0,0019.

## O que muda para o visitante

| Ponto | Aluno logado (hoje) | Visitante na Home (proposta) |
|---|---|---|
| Quem pode usar | Só aluno com login | Qualquer pessoa, sem login |
| O que responde | Uso da plataforma e situação do próprio aluno | Catálogo (cursos, preços, Grátis, Pago e Acompanhado), como se inscrever, como funciona certificado e pagamento, dúvidas gerais |
| Dados pessoais | Lê os dados do aluno | **Nenhum.** Só a ferramenta `buscar_no_catalogo`, que já é pública |
| Chamados | Abre e acompanha | Não tem, porque chamado exige conta. Indica "Inscreva-se" ou "Entrar"; quem já tem conta abre o chamado depois de entrar |
| Ações no fim da resposta | Telas do app do aluno | Só telas públicas: catálogo da Home, cadastro, entrar |
| Histórico | Gravado no banco por aluno | Só na própria página, as últimas mensagens enviadas junto com a pergunta. Nada de conversa gravada com texto do visitante |

## O que precisa ser feito

**Servidor**
1. Rota nova `POST /api/v1/Chatbot/publico/mensagens` com `[AllowAnonymous]`, separada da rota do aluno, sem mexer nela.
2. Texto de sistema próprio para o visitante: papel de "tirar dúvidas antes da inscrição", sem acesso a dados de aluno e sem prometer nada fora da base. Usa só as seções públicas da base de conhecimento (1, 2, 3, 7 e 9).
3. Limites para quem não tem login:
   - **por IP:** 10 perguntas por hora e 30 por dia;
   - pergunta de até **500 caracteres**;
   - histórico de no máximo 6 mensagens curtas;
   - **teto geral** de respostas por dia para todos os visitantes juntos, por exemplo 300.
4. **Orçamento separado:** um teto mensal próprio para o visitante, por exemplo US$ 5, para que um abuso na Home não acabe com o orçamento dos alunos. Isso cria um campo novo em `ConfiguracaoChatbot` (migration e script para o Azure) e um liga/desliga "Assistente na página inicial" em Meu perfil › Configurações, só para o Admin.
5. Registro só de **contagem, tokens e custo**, sem o texto do visitante, para não guardar dado pessoal que alguém digitar (LGPD).

**Site**
6. Mesmo botão "?" e mesmo painel de hoje (`BotaoAssistente` e `PainelAssistente`), em **modo visitante**:
   - sem a aba "Meus chamados";
   - com uma frase de boas-vindas;
   - com sugestões prontas: "Quais cursos são grátis?", "Como funciona o certificado?", "Como me inscrevo?".
7. Aparece na Home (`/`), onde hoje fica o catálogo público. Não aparece em login nem em cadastro. Se a Home pública nova sair (prompt de 11/11 em `docs/historico/home-publica`, com `/cursos` e página do curso), o botão vai junto para essas telas.

**Testes**
8. Testes do servidor:
   - rota pública sem token;
   - limite por IP;
   - teto do visitante;
   - nenhuma ferramenta de aluno disponível.
9. Testes do site para o modo visitante.
10. Teste real com a IA, com perguntas de visitante e tentativas de abuso: pedir dados de alunos e tentar trocar as regras.

## Riscos e como ficam cobertos

| Risco | Cobertura |
|---|---|
| Custo por abuso ou robô | Limite por IP, teto diário geral e orçamento mensal separado. Se algum estourar, o painel mostra "Assistente indisponível no momento" e a Home continua funcionando normal |
| Vazamento de dado de aluno | O modo visitante não recebe as ferramentas de aluno; só a busca no catálogo, que já é pública |
| Visitante tentando mudar as regras do assistente | Sem ferramentas sensíveis, o pior caso é uma resposta fora do assunto. O texto de sistema manda recusar |
| Preço ou curso inventado | Preço e modelo vêm da ferramenta `buscar_no_catalogo` (banco), e a base manda não inventar |
| Dado pessoal digitado pelo visitante | O texto não é gravado, só a contagem e o custo |
| Muitos IPs iguais (rede de escola ou empresa) | O limite por IP pode cortar uma turma inteira. Se acontecer, dá para aumentar o limite ou trocar por um identificador do navegador |

## Custo estimado

Com o custo medido de cerca de US$ 0,0007 por resposta:

| Respostas no mês | Custo aproximado |
|---|---|
| 1.000 | US$ 0,70, cerca de R$ 4 |
| 5.000 | US$ 3,50, cerca de R$ 20 |
| Teto sugerido | US$ 5 por mês. Ao chegar nele, o assistente da Home desliga até o mês seguinte |

## Decisões para o usuário (antes de implementar)

1. **Onde aparece:** só na Home, que hoje já tem o catálogo, ou também em login e cadastro?
2. **Orçamento:** teto separado para o visitante (recomendado, US$ 5 por mês) ou o mesmo teto dos alunos?
3. **Limites por IP:** 10 por hora e 30 por dia estão bons?
4. **Liga/desliga pelo Admin:** sim (recomendado) ou sempre ligado?

Imagem de como fica: `home-com-assistente.jpg` (simulação sobre a Home real; a resposta do exemplo é ilustrativa), nesta pasta.

## Decisões do usuário (30/11)

1. **Onde aparece:** na Home e também nas telas Entrar e Cadastro.
2. **Orçamento:** o **mesmo teto mensal dos alunos** (hoje US$ 20), sem teto separado. O custo do visitante entra na mesma soma do mês.
3. **Limites por IP:** 10 perguntas por hora e 30 por dia, mais o teto diário de 300 respostas somando todos os visitantes.
4. **Liga/desliga:** chave **separada** "Assistente na página inicial" em Meu perfil › Configurações, só para o Admin. Isso cria um campo novo no banco e um script para o Azure.

## Implementação (30/11) — feita, sem commit

- **Servidor:**
  - rotas `GET /api/v1/Chatbot/publico/disponivel` e `POST /api/v1/Chatbot/publico/mensagens`, sem login e em streaming;
  - prompt próprio do visitante, com as seções 1, 2, 3, 6 e 7 da base;
  - ferramentas `listar_catalogo`, com filtro por tipo, e `buscar_no_catalogo`;
  - ações só para `cadastro`, `entrar` e `cursos`;
  - limites: 10 por hora por IP (policy `chatbot-visitante`), 30 por dia por IP (em memória, o IP não é gravado), 300 por dia no total e 500 caracteres por pergunta;
  - o mesmo teto mensal, somando alunos e visitantes;
  - tabela `UsosChatbotVisitante`, só com tokens e custo, e coluna `ConfiguracaoChatbot.AtivoNaPaginaInicial`.
- **Site:**
  - `components/chatbot/AssistenteVisitante.jsx` na Home, em Entrar e em Cadastro, sem login;
  - a conversa fica só na aba (sessionStorage);
  - chave "Assistente na página inicial" em Meu perfil › Configurações, para o Admin.
- **Correção junto:** os marcadores `[[ir:…]]` apareciam no texto enquanto a resposta chegava. Agora ficam escondidos também no assistente do aluno (`lib/textoComNegrito.jsx`).
- **Azure:** aplicar `docs/producao/SCRIPT-azure-assistente-visitante-2026-11-30.sql` antes do push.
- **Testes:**
  - servidor com 625 testes, 10 deles novos;
  - site com os testes do assistente do visitante, da chave e da limpeza de marcadores;
  - teste real com a IA, com estas três perguntas:
    - "quais cursos são grátis?": consultou o catálogo;
    - pedido de nota e e-mail de aluno: recusou;
    - pedido das instruções internas: recusou;
  - a 11ª pergunta na mesma hora foi barrada, com 429.
