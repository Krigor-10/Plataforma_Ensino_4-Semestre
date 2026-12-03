# Cores por tipo de conteúdo — decidido 28/11/2026

Imagem: `cores-tipos-proposta.png`. Usuário escolheu a **opção B (quadrado cheio na cor do tipo)**.

- Texto azul `#3b82f6`, PDF laranja `#f97316`, Vídeo rosa `#ec4899`, Link externo cinza-azulado `#94a3b8`, Imagem ciano `#06b6d4`, Quiz roxo (marca). Tokens `--cor-tipo-*` em base.css; mapa em `frontend/src/lib/tipoConteudo.js`.
- Aplicado (sem commit) nas telas de módulo do aluno, do professor e do coordenador/Admin (`PainelItensModulo` via `corIcone`), no seletor "Tipo de conteúdo" (círculo na cor do tipo; escolhido fica cheio) e na pré-visualização grande do formulário.
- O verde deixou de indicar estado nos ícones: concluído/publicado/rascunho continua no texto da linha.
- Fora: app do celular e tela Progresso do aluno (redesign ainda em decisão, docs\historico\progresso-aluno).
- 28/11: + check verde no canto do ícone (`marcaOk` no PainelItensModulo): concluído (aluno) / publicado (professor). Coordenador/Admin sem check (só veem publicado). Sem commit.
- 28/11: tela do módulo (PainelItensModulo, aluno/professor/coordenador): saiu o selo de tipo da direita de cada item (o tipo já aparece à esquerda); as quantidades foram para a direita do cabeçalho com ícone e separador (`resumoPartes`: conteúdos | quizzes | concluídos no aluno, rascunhos em laranja no professor). Sem commit.
