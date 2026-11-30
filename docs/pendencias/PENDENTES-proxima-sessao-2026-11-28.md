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
8. **Build EAS do app** depois do item 3: o APK atual não conhece as situações novas de certificado.
