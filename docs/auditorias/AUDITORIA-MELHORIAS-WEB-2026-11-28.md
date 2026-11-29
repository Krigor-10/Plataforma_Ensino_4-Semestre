# Auditoria técnica — melhorias web CodeRyse (28/11/2026)

**Escopo:** os 4 itens pedidos: feedback do coordenador, rolagem da área de conteúdos, conclusão/certificado/notificações e criação de avaliação pelo professor.
**Natureza:** só análise. Nenhum código, banco, migration ou configuração foi alterado. Base: `main` em `03b1d1e`, mais a leitura do vídeo `C:\Users\Krigor\Videos\criar avaliacao pelo professor.mp4`.

Raiz do projeto nos caminhos abaixo: `E:\Projetos\Projetos\Projetos\Edtech\ConsoleApp3\`.

---

## A. Diagnóstico geral

**Estado atual da estrutura**
- **Servidor:** .NET 10 + EF Core (SQL Server). Regras no `Services/`, entidades no `Models/`, rotas no `Controllers/`.
- **Site:** React/Vite em `frontend/src`. **App:** Expo em `mobile/`.
- **Notificações:** a infraestrutura já está completa e não precisa ser recriada.
  - entidade `Models/Notificacao.cs`, com `Tipo` gravado como **int**, `Mensagem` com no máximo 500 caracteres e `Link`;
  - serviço `Services/NotificacaoService.cs` (`NotificarAsync`, `NotificarVariosAsync`, listar, contar não lidas, marcar lida e marcar todas);
  - rotas em `Controllers/NotificacoesController.cs`;
  - sino do site em `frontend/src/pages/workspace/BarraTopo.jsx`, que busca a contagem **a cada 30 s**. Não há tempo real (SignalR/WebSocket);
  - o app do celular tem uma tela de notificações própria.
- **Certificado:** a regra é única e fica no servidor (`Services/CertificadoService.cs`), com emissão **automática e idempotente**.
  - O curso Acompanhado emite em lote no encerramento (`EmitirCertificadosDoCursoAsync`).
  - Para quem ainda tinha pendência, a emissão é tentada de novo a cada conteúdo concluído, quiz enviado, nota lançada e pagamento confirmado (`TentarEmitirAutomaticamenteAsync`).

**Problemas encontrados (resumo)**

| # | Problema | Onde |
|---|---|---|
| 1 | Não há registro formal de avaliação do coordenador. O "motivo" da devolução só existe no texto da notificação e **se perde quando passa de 500 caracteres** (a notificação falha em silêncio). | `CursoService.ConcluirDevolucaoAsync` |
| 2 | Rolagem interna: a tela do módulo tem **altura fixa** (100dvh − topo) em telas ≥ 768px, e só o painel de itens rola. | `workspace.css` `.modulo-gestao` + `.painel-itens-modulo { overflow-y: auto }` |
| 3a | O aluno não recebe aviso de que o professor concluiu ou o coordenador encerrou o curso. A notificação "Curso encerrado" vai **só para os Admins**. | `CursoService.EncerrarCursoAsync` |
| 3b | **Não existe notificação de "nova avaliação publicada".** Não há tipo nem chamada. | `TipoNotificacao`, `AvaliacaoService` |
| 3c | A pendência "avaliação não realizada" aparece como "**pendente de correção**", e a situação `AguardandoCorrecao` mistura "não fez" com "esperando correção". | `CertificadoService.ObterSinaisAsync/MontarPendencias` |
| 3d | O site não mostra ao aluno, na trilha nem no Progresso, que o certificado está esperando o encerramento. Só a tela Certificados mostra a primeira pendência. | `SecoesAluno.jsx`, `SecaoCertificados.jsx` |
| 4 | A avaliação nova **já começa em Rascunho** (no site e no servidor). O problema é que a etapa "Dados gerais" deixa escolher **Publicado antes de existir questão**, e o servidor recusa com uma mensagem que fala "quiz" mesmo numa Prova. | `AssistenteQuizAvaliacao.jsx`, `AvaliacaoService.CriarAvaliacaoAsync` |

**O que já existe e pode ser aproveitado**
- Notificações: tabela, serviço, rotas, sino com contagem e "marcar como lida".
- Regras de certificado e situação (`/Certificados/status`), que o app do celular já mostra por situação (`mobile/src/lib/certificados.js`).
- Bloqueio de publicação sem questão, no servidor, tanto na criação quanto na edição.
- Notificação de conteúdo publicado: já existe (`ConteudoDidaticoService.NotificarAlunosDoCursoAsync`) na criação já publicada e na passagem para Publicado.
- Gerenciador central de trava de rolagem (`hooks/useBloqueioScroll.js`), com rede de segurança no logout (`App.jsx`, `limparBloqueiosScroll`).
- Componentes desta semana: `CartaoCursoModulo` e `FaixaAcoesCurso`. A faixa é o lugar natural dos avisos ao aluno.

---

## B. Análise individual

### Item 4 — Criação de avaliação pelo professor (prioridade de correção: rápida)

1. **Situação atual**
   - **Padrão do site:** Rascunho. `criarEstadoInicialFormulario` usa `OPCOES_STATUS_PUBLICACAO[0]` = "1", e a edição usa `avaliacaoParaEditar.statusPublicacao || 1`.
   - **Padrão do servidor:** Rascunho. Isso vale para `CriarAvaliacaoDto.StatusPublicacao`, para `AtualizarAvaliacaoDto` e para a entidade `Avaliacao.StatusPublicacao`.
   - **No vídeo:** o formulário abre em Rascunho e o professor troca para **Publicado** na etapa "Dados gerais". Ao clicar em "Criar avaliação e continuar", o servidor responde "Adicione ao menos uma questão antes de publicar o quiz." e a avaliação não é criada.
   - **Comentário desatualizado:** em `AtualizarAvaliacaoAsync` o comentário diz que a criação não bloqueia, mas desde a auditoria de progresso a criação também bloqueia.
2. **Situação esperada:** a avaliação nova nasce em Rascunho e só pode ser publicada depois de ter questões válidas. A validação existe no site e no servidor.
3. **Diferença:** o site oferece "Publicado" num momento em que publicar é impossível, e a mensagem cita "quiz" para Prova e Exercício.
4. **Arquivos**
   - `frontend/src/pages/workspace/AssistenteQuizAvaliacao.jsx`: dois `<select id="avaliacao-status">`, um no modo quiz e outro no modo prova/exercício, por volta das linhas 1059 e 1088.
   - `Services/AvaliacaoService.cs`: linhas ~205–210 e ~243–246, só o texto da mensagem e o comentário.
   - Testes: `frontend/src/pages/workspace/AssistenteQuizAvaliacao.test.jsx` (se existir) e `Tests/*Avaliacao*`.
5. **Métodos e rotas:** `CriarAvaliacaoAsync`, `AtualizarAvaliacaoAsync`, `POST /Avaliacoes`, `PUT /Avaliacoes/{id}`.
6. **Tabelas:** `Avaliacoes` e `QuestoesPublicadas`, sem mudança.
7. **Migration:** não.
8. **Site**
   - Na criação, sem id e sem questão, a opção "Publicado" fica desabilitada ou escondida, com a dica "Publique depois de adicionar as questões".
   - Na edição com 0 questões, a mesma regra.
   - Com questões, "Publicado" fica liberado.
   - A validação no site acontece antes do envio.
9. **Servidor:** trocar a mensagem por "Adicione ao menos uma questão antes de publicar a avaliação." (genérica) e corrigir o comentário. A regra continua a mesma.
10. **Dependências:** a publicação pelo menu ⋮ ou em lote já passa por `AtualizarAvaliacaoAsync`, com o mesmo bloqueio.
11. **Riscos:** baixo. As avaliações existentes não mudam, e a edição de uma avaliação já publicada continua igual.
12. **Testes**
    - criar em Rascunho;
    - tentar publicar sem questão (site bloqueia e servidor recusa);
    - publicar com questão;
    - editar avaliação publicada;
    - quiz vinculado a conteúdo.
13. **Esforço:** baixo, cerca de 1–2 h, em 2–3 arquivos.

---

### Item 2 — Rolagem da área de conteúdos

1. **Situação atual**
   - O componente compartilhado é `frontend/src/components/PainelItensModulo.jsx`, usado por `TelaModuloGestaoAluno.jsx`, `TelaModuloGestaoProfessor.jsx` e `TelaModuloGestao.jsx` (Coordenador e Admin). As três envolvem o conteúdo em `div.modulo-gestao.modulo-lista-janela`.
   - CSS em `frontend/src/styles/workspace.css`:
     - `@media (min-width: 768px) .modulo-gestao { height: calc(100dvh - var(--altura-topbar) - (var(--espaco-xl) * 2)) }`, com uma variante `.layout-principal--com-tabs .modulo-gestao` que desconta mais 44px (por volta da linha 9867);
     - `.modulo-lista-janela__painel { flex: 1; min-height: 0 }`;
     - `.painel-itens-modulo { flex: 1; min-height: 0; overflow-y: auto }` (por volta da linha 10380).
   - **Causa:** a tela tem a altura da janela, e o painel do módulo é o único elemento que rola. Com muitos itens, só ele rola, a página não se move, e o cabeçalho do curso e do módulo fica preso no topo do painel.
   - **Celular (< 768px):** não há altura fixa e a página rola normalmente. O problema é **só no desktop e no tablet largo**.
   - **Tela da avaliação** (`TelaAvaliacaoGestao.jsx`, `.avaliacao-gestao`): não usa a altura fixa e não é afetada.
   - **Logout e Home pública:** a trava de rolagem é central (`hooks/useBloqueioScroll.js`) e o logout já chama `limparBloqueiosScroll()` (`App.jsx` linhas ~97 e ~126). Não achei, lendo o código, outra trava em `html` ou `body`. É preciso **reproduzir no app** antes de corrigir. Suspeitas a conferir: um `Modal` que monte depois da limpeza (corrida no desmonte) e o `overflow: hidden` de seções em `publico.css` (linhas 124, 299 e 375), que são locais e não do `body`.
2. **Situação esperada:** a página rola inteira, o topo da aplicação continua acessível, e só os componentes que precisam rolar sozinhos continuam com rolagem própria (janelas, menus, lista lateral).
3. **Diferença:** a altura fixa mais o `overflow-y` do painel.
4. **Arquivos:** `frontend/src/styles/workspace.css`, só esses dois blocos. Talvez `PainelItensModulo.jsx`, se o cabeçalho do módulo passar a ficar "grudado" (sticky) ao rolar.
5. **Componentes:** `PainelItensModulo`, `TelaModuloGestao*`. A janela `JanelaPreviaItem` continua com a rolagem dela.
6. **Tabelas:** nenhuma.
7. **Migration:** não.
8. **Site**
   - tirar a altura fixa de `.modulo-gestao` no desktop;
   - tirar `overflow-y: auto` e `flex: 1` do `.painel-itens-modulo`;
   - opcional, a decidir: cabeçalho do módulo `position: sticky` abaixo do topo.
9. **Servidor:** nada.
10. **Dependências:**
    - a seleção em lote do professor (barra de seleção dentro do painel);
    - o "Continuar" do aluno, que rola até o item com `scrollIntoView`: hoje rola o painel e passa a rolar a página, comportamento a conferir;
    - a linha de ligação do quiz vinculado (pendência 3 da lista).
11. **Riscos:** médio-baixo. O comentário do CSS diz que a altura fixa foi pedida no ajuste "correções-1, item 7" para a lista rolar dentro do painel. Como a decisão está sendo revertida, é preciso conferir que a página não "pula" ao abrir a janela de prévia.
12. **Testes**
    - módulo com 30+ itens nos 4 perfis, em 1440, 1024 e 375;
    - "Continuar" do aluno levando ao item certo;
    - seleção em lote;
    - abrir e fechar a prévia;
    - logout pelo módulo e volta para a Home rolando.
13. **Esforço:** baixo, cerca de 2–3 h, com a conferência nos 4 perfis. 1–2 arquivos.

---

### Item 3 — Conclusão, certificados e notificações (maior prioridade)

#### 3.1 Regras de conclusão, como estão no código

| Conceito | Onde | Regra atual |
|---|---|---|
| Progresso de conteúdo | `ProgressoAlunoService`, `ProgressoCursoAluno.PercentualConclusao` | conteúdos + quizzes (`PesoProgresso`) |
| Conclusão do módulo | `ProgressoModuloAluno` | 100% do módulo |
| Quiz | `RecalcularProgressoQuizAsync` | conta como enviado; **não entra na nota** |
| Avaliação formal (Prova/Exercício) | `AvaliacaoService` → `RecalcularNotaAvaliacaoAsync` | gera `LancamentoNotaAluno`; vale a melhor tentativa corrigida |
| Nota final | `Matricula.NotaFinal` | média simples das avaliações formais, de 0 a 10 |
| Nota mínima | `CertificadoService.ObterSinaisAsync` | **7,00**, só se o curso tiver avaliação formal publicada |
| Professor conclui | `CursoService.ConcluirCursoComoProfessorAsync` | marca `ConcluidoPeloProfessorEm` e avisa o coordenador (ou os Admins, no Pago) |
| Coordenador encerra | `CursoService.EncerrarCursoAsync` | só Acompanhado e Gratuito; no Acompanhado **emite em lote** |
| Elegibilidade | `CertificadoService.MontarPendencias` | matrícula aprovada + acesso liberado + progresso 100% + nenhuma avaliação formal publicada **sem lançamento** + nota ≥ 7 (se houver formal) + Acompanhado encerrado |
| Emissão automática | `TentarEmitirAutomaticamenteAsync` | chamada ao concluir conteúdo, enviar quiz, ter nota lançada, ter pagamento confirmado e na aprovação da matrícula |

**O ciclo esperado já está implementado.** O curso Acompanhado não emite só porque foi encerrado nem só porque chegou a 100%. Quem fica com pendência é reavaliado sozinho quando termina, sem precisar pedir. O que falta é **comunicação** e **separar os estados**.

**Achados**
- **(3c) Rótulo errado.** O sinal `AvaliacaoPendenteCorrecao` é verdadeiro quando existe avaliação formal publicada **sem lançamento** para o aluno, ou seja, também quando o aluno **ainda não fez**. A mensagem diz "pendentes de correção" e a situação vira `AguardandoCorrecao`. Como desde 27/11 só existem questões objetivas, corrigidas na hora, quase sempre isso significa "**não realizada**".
- **Situação genérica.** `AcompanhadoNaoEncerrado` vale tanto para "professor ainda não concluiu" quanto para "esperando o coordenador". A mensagem fala só do coordenador.
- **Caso do print do usuário** ("A Acompanhado", nota 10, 100%): a única pendência é "curso não encerrado". O aluno não vê isso na trilha nem nas Avaliações. Precisaria abrir a tela Certificados.

#### 3.2 Ciclo do Acompanhado

Os seis passos pedidos já funcionam no servidor. **Não é preciso mudar regra acadêmica.** Basta acrescentar notificações e avisos, e separar as situações.

#### 3.3 Notificações

| Evento esperado | Existe? | Onde / o que falta |
|---|---|---|
| Novo conteúdo liberado → Aluno | **Sim** | `ConteudoDidaticoService` (criar já publicado e passar para Publicado). Vai para todos os alunos com matrícula **Aprovada**. Risco: publicar, despublicar e publicar de novo notifica de novo (duplicidade). |
| Nova avaliação publicada → Aluno | **Não** | Não há tipo nem chamada. Publicação em `AvaliacaoService.AtualizarAvaliacaoAsync` (mudança para Publicado) e `AvaliacaoService` linha ~1582 (`avaliacao.Publicar`, em lote). |
| Curso encerrado → Aluno | **Não** | `EncerrarCursoAsync` notifica só os Admins. O tipo `CursoEncerrado` já existe. |
| Professor concluiu (aguardando encerramento) → Aluno | **Não** | `ConcluirCursoComoProfessorAsync` avisa só coordenador ou Admins. |
| Certificado emitido → Aluno | **Sim** | `CertificadoService.NotificarCertificadoEmitidoAsync`, no lote e na emissão automática. |
| Feedback registrado → Professor | **Não** (funcionalidade nova, item 1) | — |
| Curso enviado para revisão → Coordenador | **Sim** | `CursoConcluidoPeloProfessor`, em `ConcluirCursoComoProfessorAsync`. |

- **Funcionamento geral:**
  - gravação no banco (`Notificacoes`), consulta, destinatário por `UsuarioId`, marcar lida e marcar todas, tudo funcionando;
  - atualização por *polling* a cada 30 s no site, sem tempo real;
  - falhas de gravação são registradas no log e não interrompem a operação.
- **"Notificações não estão funcionando":**
  - para **avaliação**, a causa é a falta da chamada;
  - para **conteúdo**, a chamada existe. Hipóteses a conferir no banco: o aluno do teste com matrícula ainda não "Aprovada" (pagamento pendente) ou o conteúdo publicado num caminho fora de `AtualizarConteudoAsync`. Os caminhos rastreados passam todos por lá.
- **Novos tipos:** `TipoNotificacao` é gravado como int, então valores novos (por exemplo `AvaliacaoPublicada = 12`, `CursoAguardandoEncerramento = 13`, `FeedbackCoordenador = 14`) **não precisam de migration**. Os valores antigos não mudam.

#### 3.4 Avisos ao aluno (proposta)

Uma **faixa de situação** (`FaixaAcoesCurso`, que já existe) logo abaixo do cartão do curso, na trilha, em Avaliações e no Progresso do aluno, alimentada por `/Certificados/status`. Assim a regra continua no servidor.

| Situação (servidor) | Texto proposto |
|---|---|
| progresso < 100% | (sem faixa; o "Continuar" já orienta) |
| conteúdo 100% + avaliação formal não realizada (nova: `AvaliacaoPendente`) | "Você concluiu os conteúdos. Falta(m) N avaliação(ões) para o certificado." + "Ir para avaliações" |
| nota < 7 | "Sua nota final está abaixo de 7,00. Refaça uma avaliação com tentativas liberadas." (texto a confirmar) |
| Acompanhado, professor não concluiu (nova: `AguardandoConclusaoProfessor`) | "Você cumpriu tudo! O certificado sai quando o professor e o coordenador encerrarem o curso." |
| Acompanhado, aguardando coordenador (`AguardandoEncerramento`) | "Você cumpriu tudo! O certificado sai quando o coordenador encerrar o curso." |
| Emitido | "🏆 Certificado emitido" + "Ver meu certificado" e animação discreta (uma vez por curso, guardada no `localStorage`) |

- **Atualização do selo:** quando o sino recebe "Certificado emitido", o site busca de novo as matrículas e o status do certificado. Hoje esses dados só são buscados ao abrir a tela.
- **Notificações persistentes no painel:** já existem (lista do sino). Opcional: um bloco "Avisos" no Panorama do aluno com as não lidas.

**Arquivos (item 3)**
- **Servidor:**
  - `Services/CertificadoService.cs`: separar sinais e situações e acertar os textos;
  - `Services/CursoService.cs`: notificar os alunos em `ConcluirCursoComoProfessorAsync` e `EncerrarCursoAsync`;
  - `Services/AvaliacaoService.cs`: notificar os alunos na publicação, individual e em lote;
  - `Models/Notificacao.cs`: valores novos do enum;
  - DTOs de status do certificado, se acrescentar contagem de avaliações pendentes;
  - testes em `Tests/`.
- **Site:**
  - `pages/workspace/SecoesAluno.jsx`: trilha, Avaliações e Progresso do aluno;
  - `pages/workspace/SecaoCertificados.jsx`: textos;
  - `pages/workspace/BarraTopo.jsx`: buscar de novo ao chegar um certificado novo;
  - ícones das notificações novas;
  - testes.
- **App (fora do pedido, mas afetado):** `mobile/src/lib/certificados.js` e `CertificadosScreen.jsx` mapeiam as situações. Uma situação nova precisa de rótulo lá, senão aparece um texto cru. Se mudar, precisa de **build EAS novo**.

**Tabelas:** `Matriculas`, `LancamentosNotasAlunos`, `Avaliacoes`, `ProgressosCursoAluno`, `Cursos`, `Notificacoes`. **Migration:** não.
**Riscos:**
- uma situação nova sem mapeamento no app;
- excesso de notificações (publicação em lote de 10 avaliações geraria 10 avisos por aluno; proposta: um aviso por lote);
- deixar de emitir por erro: a regra de elegibilidade **não muda**, só os rótulos.

**Esforço:** médio-alto, cerca de 1–1,5 dia, em 10–14 arquivos.

---

### Item 1 — Feedback do coordenador para o professor

1. **Situação atual**
   - O professor conclui (`POST /Cursos/{id}/concluir`, `ConcluirCursoComoProfessorAsync`), e o coordenador é notificado.
   - O coordenador revisa pela tela do curso (`PainelCursoGestao.jsx`) e pela revisão de conteúdo **somente leitura** (`Services/CursoRevisaoConteudoService.cs`).
   - Depois, o coordenador **encerra** (`EncerrarCursoAsync`) ou **devolve** (`DevolverAoProfessor…` → `ConcluirDevolucaoAsync`, com motivo opcional de até 500 caracteres).
   - O motivo **não é gravado**: só entra no texto da notificação. Como `Notificacao.Mensagem` tem no máximo 500 caracteres e o texto soma o prefixo "O curso … foi devolvido para ajustes. Motivo: ", **um motivo longo faz a notificação falhar** (exceção registrada no log e o professor sem aviso).
   - Em `Curso` existem só `ConcluidoPeloProfessorId/Em` e `EncerradoPorId/Em`. Não há campo de observação, nota ou histórico reaproveitável.
2. **Situação esperada:** uma avaliação formal do curso pelo coordenador, com nota de 0 a 10, pontos positivos, pontos de melhoria, observações, autor e data, visível ao professor e com notificação. Ela não afeta alunos nem certificados.
3. **Diferença:** é preciso criar uma entidade nova. Não há estrutura existente com essa finalidade, e reaproveitar a `Notificacao` ou o motivo da devolução seria um desvio de finalidade.
4. **Arquivos (novos e alterados)**
   - **Servidor:**
     - `Models/AvaliacaoCursoCoordenador.cs` (novo; nome a definir);
     - `Data/PlataformaContext.cs` (DbSet e configuração);
     - `Migrations/2026xxxx_AdicionarAvaliacaoCursoCoordenador.cs` (novo);
     - `DTOs/AvaliacaoCursoCoordenadorDtos.cs` (novo);
     - `Services/CursoService.cs` ou um serviço novo `Services/AvaliacaoCursoCoordenadorService.cs` + interface;
     - `Controllers/CursosController.cs`: `POST /Cursos/{id}/avaliacao-coordenador` e `GET /Cursos/{id}/avaliacoes-coordenador`;
     - `Models/Notificacao.cs`: `FeedbackCoordenador`.
   - **Site:**
     - `pages/workspace/PainelCursoGestao.jsx` (formulário no encerrar e/ou no devolver);
     - tela do curso do professor (`SecaoConteudosProfessor.jsx`): bloco "Avaliação do coordenador";
     - `BarraTopo.jsx`: ícone da notificação;
     - testes.
5. **Rotas:** as duas novas acima, mais o encerrar e o devolver existentes.
6. **Tabela nova:**
   - `AvaliacoesCursoCoordenador`: Id, CursoId (FK), CoordenadorId (FK), Nota decimal(4,2) de 0 a 10, PontosPositivos, PontosMelhoria e Observacoes (nvarchar até 2000), Momento (Encerramento|Devolucao), CriadaEm;
   - índice por CursoId;
   - várias por curso, uma por ciclo de concluir, revisar e encerrar ou devolver.
7. **Migration:** **sim**, uma tabela nova sem alterar as existentes. Precisa do script idempotente para o Azure, como em 27/11.
8. **Site:**
   - no **Encerrar curso** e no **Devolver ao professor**, o modal ganha os campos da avaliação;
   - o professor vê a última avaliação e o histórico na tela do curso dele, e recebe a notificação "Nova avaliação do coordenador".
9. **Servidor:**
   - validação: nota de 0 a 10, tamanhos, só o coordenador do curso e só com o curso concluído pelo professor;
   - a gravação acontece **na mesma transação** do encerrar ou devolver;
   - a notificação sai **fora da transação**, como no padrão atual;
   - o texto da notificação fica curto e o conteúdo vai para a tela, o que acaba com o problema dos 500 caracteres.
10. **Dependências:** item 3 (notificações). O devolver atual continua funcionando. Os testes de 27/11 do ciclo do curso (`d770f42`) precisam continuar passando.
11. **Riscos:**
    - a transação do encerramento já emite certificados, e acrescentar a gravação não pode desfazer isso;
    - a permissão de leitura: o professor só vê avaliações dos cursos dele.
12. **Testes:**
    - encerrar com avaliação;
    - devolver com avaliação;
    - outro coordenador recusado;
    - professor de outro curso não lê;
    - notificação criada;
    - certificados do lote inalterados;
    - Gratuito e Acompanhado.
13. **Esforço:** médio-alto, cerca de 1,5–2 dias, em 12–16 arquivos, mais o script para o Azure.

---

## C. Viabilidade técnica

| Item | Pode ser feito já | Exige mudança estrutural | Depende de decisão |
|---|---|---|---|
| 4 Avaliação | Sim | Não | Esconder ou desabilitar a opção "Publicado" (detalhe visual) |
| 2 Rolagem | Sim | Não | Cabeçalho do módulo grudado ao rolar? |
| 3 Certificado e notificações | Sim | Não (tipos novos sem migration) | Ver G.3–G.6 |
| 1 Feedback | Sim | **Sim (tabela nova + migration)** | Ver G.1–G.2 |

## D. Dimensionamento

| Item | Complexidade | Arquivos | Esforço | Depende de |
|---|---|---|---|---|
| 4 | Baixa | 2–3 | 1–2 h | — |
| 2 | Baixa | 1–2 | 2–3 h | — |
| 3 | Média-alta | 10–14 (+2 no app) | 1–1,5 dia | — |
| 1 | Média-alta | 12–16 + migration | 1,5–2 dias | item 3 (padrão de notificação) |

## E. Riscos de regressão

- **Certificados:** não mexer em `ObterSinaisAsync` além de separar sinais e textos. Manter os ~30 testes do `CertificadoService` e acrescentar casos.
- **Ciclo do curso** (concluir, encerrar, devolver, reabrir): repetir o roteiro de 27/11 (`docs/…teste-fluxos`), com os 4 perfis e as conversões.
- **App do celular:** situação nova sem rótulo e tipos de notificação novos sem ícone. Atualizar o mapa e gerar build EAS.
- **Rolagem:** "Continuar", seleção em lote, janela de prévia e o celular.
- **Excesso de notificações:** agrupar publicação em lote e evitar aviso repetido em publicar, despublicar e publicar.
- **Azure:** item 1 com migration. Gerar script idempotente e aplicar antes do deploy (o usuário aplica).

**Medidas de prevenção:**
- testes automáticos por item (servidor e site) antes do commit;
- conferência no app real (5173) com os usuários do seed;
- um commit por item.

## F. Planejamento de implementação

**Ordem recomendada:** 4 → 2 → 3 → 1. Primeiro as rápidas e sem risco, depois a de maior valor, por último a que tem migration.

1. **Item 4:** travar "Publicado" sem questões no site e trocar a mensagem no servidor.
   - **Aceite:** avaliação nova sempre em Rascunho; impossível publicar sem questão (site e servidor); avaliação existente intacta.
2. **Item 2:** tirar a altura fixa e a rolagem interna da tela do módulo.
   - **Aceite:** módulo com 30+ itens rola a página nos 4 perfis; topo acessível; prévia, seleção e "Continuar" funcionando; Home rola depois do logout.
3. **Item 3 em 3 etapas:**
   - a) separar as situações no servidor (`AvaliacaoPendente`, `AguardandoConclusaoProfessor`) e acertar os textos, mais os rótulos no site e no app;
   - b) notificações novas: avaliação publicada, professor concluiu e curso encerrado para os alunos;
   - c) faixa de situação na trilha, em Avaliações e no Progresso, recarregar ao chegar certificado e animação discreta.
   - **Aceite:** em cada cenário da seção 6 o aluno vê o estado certo sem abrir a tela Certificados; o certificado sai sozinho quando a pendência some; nenhuma emissão indevida.
4. **Item 1:** entidade, migration, rotas, formulário no encerrar e no devolver, bloco do professor e notificação.
   - **Aceite:** coordenador registra nota de 0 a 10 com os textos; professor vê e é notificado; alunos e certificados não mudam.

**Testes de regressão do planejamento (todos os itens):** os 19 cenários da seção 6 do pedido, com destaque para:
- os três modelos de curso (pago, gratuito, acompanhado);
- aluno com pendência, nota abaixo do mínimo e nota suficiente;
- encerramento pelo professor e pelo coordenador;
- emissão automática;
- as três notificações;
- avaliação: rascunho, publicar válida e publicar vazia;
- rolagem com muitos itens no desktop e no celular;
- logout e volta para a Home.

## G. Pendências de decisão

Só o que as regras atuais não definem:

1. **Feedback — quando registrar:** só no encerramento, no encerramento e na devolução, ou também a qualquer momento depois? A avaliação é **obrigatória** para encerrar?
2. **Feedback — quem vê:** só o professor, ou também o Admin? O professor vê a **nota** ou só os textos? Pode ser editada depois de enviada?
3. **Notificar "nova avaliação publicada"** também para **quiz**, ou só para Prova e Exercício? Hoje o quiz se comporta como conteúdo do módulo.
4. **Notificar "curso encerrado"** para **todos os alunos**, ou só para quem ainda tem pendência? Quem recebe o certificado no lote já é avisado por "Certificado emitido".
5. **Avisar o aluno quando o professor concluir** o curso (antes do coordenador)? Ou só no encerramento?
6. **Nota abaixo de 7 sem tentativas restantes:** que texto mostrar ("procure o professor"?)? Não existe regra de recuperação definida.
7. **Rolagem:** o cabeçalho do módulo fica **grudado** ao rolar a página, ou rola junto?

---

## Decisões do usuário (28/11)

- **Item 4:** APLICADO (`c7eb6a8`). "Publicado" fica desabilitado, com dica, enquanto não há questão.
- **Item 2:** APLICADO (`7fd8626`). Página rola inteira, **sem a caixa** em volta dos itens, cabeçalho do módulo **grudado** em telas ≥ 768px (no celular rola junto). Logout → Home: não reproduziu bloqueio.
- **G.3:** notificar "Nova avaliação publicada" **só para Prova e Exercício** (quiz não).
- **G.4:** "Curso encerrado" vai **só para quem ficou com pendência**. Quem recebe o certificado no encerramento já é avisado por "Certificado emitido".
- **G.5:** **não** avisar o aluno quando o professor conclui; só no encerramento. A faixa na tela mostra a espera.
- **G.6:** nota final < 7 sem tentativas → faixa orienta a **abrir um chamado** ("Fale com o suporte"), com botão.
- **G.1, G.2 e G.7** (feedback e rolagem): G.7 decidido (grudado). G.1 e G.2 ficam para o item 1.
- **Item 3:** APLICADO (commit seguinte a `7fd8626`).
  - **Servidor:** situações novas `AvaliacaoPendente` e `AguardandoConclusaoProfessor` (a regra de emissão não mudou); aviso "Nova avaliação publicada" (só Prova e Exercício); "Curso encerrado" para quem ficou sem certificado.
  - **Site:** faixa de situação na trilha, em Avaliações e no Progresso do aluno; "Falar com o suporte" abre o chamado já preenchido; o status se atualiza quando chega notificação nova; brilho discreto na 1ª vez do certificado emitido.
  - **App:** rótulos das situações novas e ícones das notificações novas. **Precisa de build EAS**: o APK atual (versionCode 8) não conhece as situações novas, e o curso nessas situações some da seção "Em andamento" da tela Certificados até o app ser atualizado.
- **Item 1 (feedback do coordenador):** ficou para 29/11 a pedido do usuário. Ver abaixo.

## Decisões do usuário (29/11)

- **G.1 — quando:** no **Encerrar curso** e no **Devolver ao professor**. A avaliação é **opcional** nos dois; se o coordenador preencher algum texto, a **nota (0 a 10) passa a ser obrigatória**.
- **G.2 — quem vê:** o **professor do curso e o Admin** veem tudo, **com a nota** (o coordenador do curso também). O aluno nunca vê.
- **G.2 — edição:** **só o autor** pode editar; o professor é avisado de novo e aparece "editada em".
- **Item 1:** APLICADO (commit seguinte a `7b0ce97`).
  - **Servidor:**
    - tabela nova `FeedbacksCurso` (entidade `FeedbackCurso`: autor, momento Encerramento/Devolução, nota 0–10, pontos positivos, pontos de melhoria, observações e motivo da devolução, até 2000 caracteres cada);
    - gravada no mesmo `SaveChanges` do encerrar/devolver;
    - rotas novas `GET /Cursos/{id}/feedbacks` e `PUT /Cursos/{id}/feedbacks/{feedbackId}`;
    - notificação nova `FeedbackCoordenador = 13` (sem migration, é int).
  - **Motivo da devolução:** passa a ser **gravado** (também o do Admin ao devolver um Pago, sem nota). A notificação ficou curta ("Veja o motivo… na tela do curso"), o que acaba com o erro do motivo longo. Limite do motivo: 500 → 2000.
  - **Link da notificação ao professor:** era `/app/cursos/{id}`, que não existe no menu do professor. Passou a `/app/conteudos/{id}` (vale também para "Curso reaberto para ajustes").
  - **Site:**
    - botão "Avaliar o curso para o professor (opcional)" nos modais de Encerrar e Devolver;
    - se der erro, a janela fica aberta com o que foi digitado;
    - bloco "Avaliação do coordenador" na tela do curso do professor e na do coordenador/Admin, com a mais nova aberta, "Ver anteriores (N)" e "Editar" só para o autor.
  - **App do celular:** não muda (é só do aluno).
  - **Azure:** aplicar `docs/producao/SCRIPT-azure-feedback-coordenador-2026-11-29.sql` **antes do push** (testado duas vezes no LocalDB; a segunda execução não faz nada).
