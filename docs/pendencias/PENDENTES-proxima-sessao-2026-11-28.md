# Pendências para a próxima sessão (registradas em 28/11/2026)

1. ~~**Tela Progresso › curso do aluno — redesign**~~ — **FEITO em 29/11** (v3 aprovada: `docs/progresso-aluno/progresso-aluno-proposta-v3.png`), sem commit.
2. ~~**KPI "Conteúdos concluídos" não conta quiz**~~ — **FEITO em 29/11** junto com o item 1: virou "Itens concluídos" (conteúdos + quizzes) na trilha e no Progresso.
3. ~~**Quiz vinculado a um material, na tela do módulo do aluno**~~ — **FEITO em 29/11**, sem commit: com 2+ quizzes do mesmo conteúdo o traço agora é contínuo até o último quiz (site: `PainelItensModulo` + `--vinculado-continua`; app: `conectorVinculoContinua`). Antes/depois aprovado: `quiz-vinculado-conector-antes-depois.png`. Print original: `2026-11-28-quiz-vinculado-conector.png`.
   - O usuário circulou o grupo "1 - Material Didático" + "2 - Quiz" + "3 - Quiz" (os dois quizzes "Quiz sobre 1 - Material Didático") e marcou o encaixe do conector entre eles.
   - Leitura provável: o traço de vínculo não sai do material nem liga os quizzes num traço contínuo — cada quiz tem o seu "└" solto, com espaço entre o card do material e o 1º quiz, e quebra entre o 2º e o 3º. Esperado: um traço só, saindo do material e descendo até o último quiz vinculado (ou o grupo inteiro num mesmo bloco).
   - **Confirmar com o usuário o que exatamente corrigir antes de mexer** (mostrar imagem antes/depois). Código: `PainelItensModulo.jsx` (`painel-itens-modulo__conector-vinculo`, `--vinculado`) e o CSS em `styles/workspace.css`.
   - Obs.: o print ainda é da versão antiga (ícones verdes, selo de tipo à direita) — o deploy de 03b1d1e estava em andamento.
4. **Admin › Gestão › Alunos: falta filtro por curso** — print: `2026-11-28-alunos-admin-filtro-curso.png` (usuário marcou o espaço à direita dos chips "64 cadastrados · 63 ativos · 1 inativo").
   - Objetivo: saber quais alunos, e quantos, estão ativos num curso específico.
   - Ideia inicial (confirmar antes, com imagem): select "Curso: Todos" na mesma linha dos chips, no padrão dos filtros da tela Cursos; com um curso escolhido, a tabela mostra só os alunos com matrícula ativa nele e os chips passam a contar dentro do curso; "Limpar filtros" zera também o curso.
   - Código: `frontend/src/pages/workspace/SecaoAlunos.jsx` (lista e chips). Ver se os dados de matrícula por aluno já chegam no front ("Cursos matriculados" já aparece na tabela) antes de pensar em endpoint novo.
5. **Aluno › Catálogo de Cursos: filtro por tipo** — print: `2026-11-28-catalogo-aluno-filtro-tipo.webp` (usuário marcou o espaço entre o título "Catálogo de Cursos" e a busca).
   - Filtrar por Grátis, Pago e Acompanhado (com acompanhamento).
   - Ideia inicial (confirmar com imagem antes): abas ou chips "Todos | Grátis | Pagos | Com acompanhamento" com a contagem de cada um, na linha do título, sem tirar a busca; somando com a busca.
   - Atenção: no catálogo o "Com acompanhamento" aparece como selo em curso Pago e também em curso Gratuito (print: "Redes de Computadores (Teste Chatbot)" é Grátis + acompanhamento) — definir com o usuário se "Acompanhado" é um tipo à parte ou um filtro que combina com Grátis/Pago.
   - Também vale para o catálogo público (Home/`/cursos`)? Perguntar.
6. **Professor › Acadêmico › Cursos: falta a busca de cursos** — print: `2026-11-28-cursos-professor-busca.webp` (usuário marcou a linha do título "Cursos").
   - Colocar o campo "Pesquisar cursos" à direita do título, igual ao que já existe em Cursos do Admin/Coordenador e no Catálogo do aluno (`campo-busca`).
   - A mesma grade (`GradeCursosProfessor`) é usada em Avaliações e Progresso do professor — perguntar se a busca entra nas três.
7. ~~**Feedback do coordenador para o professor**~~ — **FEITO em 29/11** (item 1 da auditoria; decisões na seção "Decisões do usuário (29/11)" de `docs/auditorias/AUDITORIA-MELHORIAS-WEB-2026-11-28.md`).
   - Migration `AdicionarFeedbacksCurso` (tabela nova `FeedbacksCurso`). **Antes do push**, aplicar no Azure `docs/producao/SCRIPT-azure-feedback-coordenador-2026-11-29.sql`.
   - Bug do motivo longo da devolução corrigido (motivo gravado, notificação curta).
8. **Build EAS do app** depois do item 3: o APK atual não conhece as situações novas de certificado. — **FEITO em 29/11**, APK pronto (build `67b036a1-308d-4351-a909-c6d59ae5d5cc`, versionCode 9 só no `mobile/app.config.js` local, sem commit).

## Registradas em 29/11/2026 (noite), para ajustar em 30/11

9. **Cabeçalho do módulo (tela de conteúdos do módulo)**: prints `2026-11-30-cabecalho-modulo-aluno.png` (aluno, Desenvolvimento Web › Módulo 1) e `2026-11-30-cabecalho-modulo-coordenador.png` (coordenador, curso E2E C3). O usuário circulou a faixa "MÓDULO 01 / Módulo 1" com os chips "3 conteúdos · 2 quizzes · 5 de 5 concluídos · 5 itens".
   - Hoje é uma faixa escura sem cara de cartão, entre o cabeçalho do curso e a lista de itens, igual nos dois perfis.
   - O usuário só disse "ajustar cabeçalho": **perguntar o que incomoda e mostrar imagem antes/depois** antes de mexer.
   - Contexto que já existe: `modulo-hoje-com-caixa.png`, `modulo-proposta-sem-caixa.png`, `modulo-rolado-cabecalho-*.png` nesta pasta e o prompt solto `docs/TelaConteudosProfessor/PROMPT-agente-cabecalho-modulo-sem-redundancia.md` (não versionado).
10. **Panorama do aluno: KPIs no rodapé somem quando há muitos cursos**: print `2026-11-30-dashboard-aluno-kpis-rodape.png`.
    - Os 4 KPIs (Cursos em andamento, Conteúdos concluídos, Módulos concluídos, Progresso geral) ficam abaixo da lista "Meus cursos ativos"; com mais cursos eles descem para fora da tela.
    - A seta do usuário vai do rodapé até o topo, perto de "Olá, Maria": subir os KPIs para o topo (abaixo da saudação ou antes do cartão "Em andamento"). Confirmar com imagem.
    - Obs.: o KPI ainda diz "Conteúdos concluídos" aqui; no Progresso virou "Itens concluídos". Ver se vale alinhar.
    - Código: `frontend/src/pages/workspace/DashboardAluno.jsx`.
11. **Estrutura muda de posição de uma tela para outra (cabeçalho e botão Voltar)**: vídeo `E:\Mobile\2026-11-30-posicao-cabecalho-voltar.mp4` (fora do repositório, não versionar).
    - Navegando entre telas, o cabeçalho do curso e o botão "Voltar" aparecem em lugares diferentes (largura, recuo e altura mudam), o que atrapalha a usabilidade.
    - Esperado: mesmo container e mesma posição do "Voltar", da trilha (breadcrumb) e do cabeçalho em todas as telas de curso/módulo.
    - Nos prints do item 9 já se vê: no aluno o "Voltar" fica bem à esquerda e o cabeçalho é mais largo; no coordenador os dois são mais estreitos e recuados.
    - Antes de corrigir: assistir o vídeo, listar as telas e medir a posição de cada uma.
12. **Botão "Voltar" some dependendo da resolução** (tela do módulo do Admin/Coordenador, curso Introdução à Inteligência Artificial, com o menu lateral recolhido): prints em três larguras.
    - `2026-11-30-voltar-sumiu.png`: tela mais estreita, o Voltar não aparece; sobra só um espaço vazio à esquerda da trilha "Cursos › …".
    - `2026-11-30-voltar-cortado.png`: largura média, o Voltar aparece cortado ("Voltar" sem a seta, colado na barra lateral).
    - `2026-11-30-voltar-visivel.png`: tela larga, o "← Voltar" aparece inteiro.
    - Leitura provável: o Voltar fica numa coluna/posição à esquerda do conteúdo (fora do container centralizado), e quando a margem lateral encolhe ele vai para baixo da barra lateral ou sai da tela.
    - Resolver junto com o item 11: Voltar dentro do mesmo container do cabeçalho, sempre visível, na mesma linha da trilha (breadcrumb), em qualquer largura. Testar em 1280, 1366, 1536 e 1920 de largura, com o menu lateral aberto e recolhido.
13. ~~**URGENTE — Professor › Acadêmico › Cursos: separar em abas "Em andamento" e "Encerrados"**~~ — **FEITO em 30/11**, sem commit: abas nas 3 telas (Cursos, Avaliações, Progresso), Em andamento = só em montagem, o resto em Encerrados; aba guardada na sessão; imagens `docs/cursos-professor-abas/`. Texto original:, igual às abas de navegação das telas Cursos do Coordenador e do Admin.
    - Hoje a grade mostra todos os cursos juntos, só com o selo no rodapé do cartão ("Encerrado", "À venda", "Em andamento"). Print do usuário (só no chat, professor Heitor): Desenvolvimento Web "Encerrado", Engenharia de Software e Introdução à IA "À venda", Python "Em andamento", Redes e Infraestrutura "À venda"; ele sublinhou os selos.
    - Objetivo: o professor saber de cara quais cursos já foram encerrados e quais ainda estão em andamento.
    - Definir com o usuário em qual aba entram os cursos "À venda" (Gratuito/Pago concluídos e publicados) e os "Concluído · aguardando coordenador"; mostrar imagem antes de aplicar.
    - Ver como as abas do Coordenador/Admin são feitas (`SecaoCursos.jsx`) e reaproveitar o mesmo componente/estilo. A grade do professor é `GradeCursosProfessor`, também usada em Avaliações e Progresso — perguntar se as abas entram nas três. Combinar com o item 6 (busca nos Cursos do professor).
14. **IMPLEMENTADO em 30/11, sem commit** (decisões: Home, Entrar e Cadastro; mesmo teto mensal; 10 por hora e 30 por dia por IP; chave separada para o Admin). Antes do push, aplicar no Azure `docs/producao/SCRIPT-azure-assistente-visitante-2026-11-30.sql`. — **Estudo FEITO em 30/11** (`docs/chatbot-home-publica/ESTUDO-viabilidade-chatbot-home-publica-2026-11-30.md` + `home-com-assistente.jpg`): viável com "modo visitante" (rota pública, só catálogo, limite por IP, orçamento separado); faltam as 4 decisões do fim do estudo antes de implementar. — URGENTE — Viabilidade: chatbot assistente na Home pública (catálogo inicial do site, onde o visitante se inscreve nos cursos)**.
    - Hoje o chatbot de suporte só existe dentro da área logada (site e app), usando os dados do aluno (ver memória/decisões em `docs/chatbot`).
    - Avaliar antes de decidir (é estudo de viabilidade, não aplicar direto):
      - Visitante sem login: o assistente não pode acessar dados de aluno; precisaria de um modo público, só com informações do catálogo (cursos, preços, tipo Grátis/Pago/Acompanhado, como se inscrever) e dúvidas gerais.
      - Segurança e custo: endpoint público sem autenticação expõe a chave/uso da IA (Haiku) — precisa de limite por IP/sessão, tamanho máximo de mensagem, e não abrir ferramentas internas.
      - Abrir chamado/suporte sem conta: não é possível como hoje (chamado é do usuário logado); talvez só direcionar para "Inscreva-se"/"Entrar".
      - Onde fica na tela: mesmo botão flutuante "?" do app logado, na Home e em `/cursos`.
    - Entregar: resumo do que dá para fazer, o que muda no servidor (rota pública, prompt de sistema próprio, limite de uso) e uma imagem da Home com o botão, para o usuário decidir.
15. **Prévia de imagem no modal: Ctrl + rodinha dá zoom na página inteira, não só na imagem** — print `2026-11-30-zoom-imagem-modal-ctrl-rodinha.png` (prévia "Conteudo 1", Imagem, Módulo 01, curso Python, em Rascunho; o usuário circulou a dica "Arraste para mover · Ctrl + rodinha para zoom").
    - A dica promete zoom com Ctrl + rodinha, mas o navegador aplica o zoom dele (a página toda). Os botões − / + / Ajustar à tela funcionam.
    - Causa provável: o evento `wheel` é ouvido pelo React (`onWheel`, ouvinte passivo), então o `preventDefault()` não tem efeito. Correção provável: registrar o `wheel` com `addEventListener(..., { passive: false })` no elemento da imagem e chamar `preventDefault()` quando `ctrlKey` estiver ativo.
    - Verificar a mesma prévia no aluno, no coordenador/Admin e no PDF, se usar o mesmo visualizador (componente da prévia em janela grande, `PreviaItemAluno`).
    - Testar: Ctrl + rodinha só aumenta/diminui a imagem, a página não muda de tamanho; rodinha sem Ctrl continua rolando normalmente.
16. ~~**URGENTE — Mudanças só aparecem depois de atualizar a página (F5)**~~ — **FEITO no site em 30/11**, sem commit. O caso real era outro usuário: o professor muda e o **aluno** só via depois do F5. Agora o painel busca os dados de novo, sem tela de carregamento, quando a pessoa volta para a aba e a cada 1 minuto (`hooks/useRecargaAutomatica.js` + `WorkspaceScreen.jsx`). Não recarrega com janela aberta, com campo em foco ou com pausa pedida. Testado: o professor despublicou, e o aluno viu 4 → 3 itens em 34 s, sem F5. **App do celular também FEITO em 30/11**, sem commit: `mobile/src/lib/recargaAutomatica.js` + `AlunoWorkspace.jsx`; recarrega ao voltar para o app e a cada 1 min; pausa com qualquer janela aberta (`usePausaRecarga` nas 10 janelas). Testado no Expo web: 4 → 3 itens em 34 s. Precisa de build EAS para chegar ao celular. Texto original:: em várias ações do site (editar, alterar, salvar), a tela não mostra o resultado até recarregar. Exemplo do usuário: mudar um conteúdo de Rascunho para Publicado — o selo/estado continua "Rascunho" até dar F5.
    - Causa provável: depois da ação, o front não atualiza o estado local nem busca a lista de novo (a resposta da API é ignorada ou só um pedaço da tela é recarregado, ex.: o modal/prévia muda e a lista do módulo não, ou o contrário).
    - Levantar antes de corrigir: listar as ações afetadas, testando no app real (127.0.0.1:5173) com cada perfil. Começar por: publicar/despublicar conteúdo e quiz (prévia `PreviaItemAluno` e lista `PainelItensModulo`), editar conteúdo/quiz, criar/editar/arquivar módulo, editar curso (preço, modelo, capa), encerrar/devolver/reabrir curso, aprovar/recusar inscrição, editar/inativar aluno/professor.
    - Para cada ação: o que muda na tela sem F5 e o que não muda; depois corrigir de forma padronizada (após sucesso, atualizar o item com a resposta da API ou chamar a função de recarregar da seção), sem mudar endpoints nem regras.
    - Entregar a lista (ação × tela × atualiza sozinho? sim/não) para o usuário ver antes de aplicar a correção.
17. **URGENTE — Tela de Progresso (professor/coordenador) no mesmo estilo da tela de Progresso do aluno**.
    - Referência: o redesign v3 do Progresso do aluno, aplicado em 29/11 (`docs/progresso-aluno/progresso-aluno-proposta-v3.png`; `DetalheProgressoCurso` em `SecoesAluno.jsx`): cabeçalho do curso reaproveitado, KPIs, abas Módulos | Avaliações, linha compacta por módulo, itens com a cor do tipo e "✓ Concluído"/"✓ Respondido".
    - Provável alvo: Acadêmico › Progresso do professor (a tela que lista o progresso dos alunos num curso). Confirmar com o usuário qual tela e quais perfis (professor, coordenador, Admin) antes de mexer.
    - Levantar o que a tela mostra hoje (lista de alunos, % por aluno, notas) e propor como encaixar no estilo do aluno sem perder informação; mostrar imagem antes/depois para aprovação.
    - Não mudar endpoints nem regras de cálculo do progresso.
18. **Avaliações do curso: trocar os painéis do feedback do coordenador por botão "Avaliações" + modal com histórico** (Professor e Coordenador) — prompt completo do usuário em `PROMPT-avaliacoes-do-curso-botao-modal-2026-11-30.md`, referência `2026-11-30-avaliacoes-do-curso-referencia.webp`.
    - Primeiro análise + relatório breve (arquivos, riscos, plano), só depois implementar, com testes de regressão (histórico, permissões, edição, devolução/reenvio).
    - Pontos a decidir na análise: edição do feedback hoje sobrescreve o registro (regra 6 pede preservar histórico); "Aprovada/Reprovada" da referência não existem hoje (só Encerramento/Devolução).
