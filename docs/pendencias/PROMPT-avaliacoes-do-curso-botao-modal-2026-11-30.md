# Prompt do usuário (29/11/2026, para 30/11): Avaliações do curso em botão + modal

Imagem de referência: `2026-11-30-avaliacoes-do-curso-referencia.webp`. Em cima, a tela do Professor; embaixo, a do Coordenador: curso Python (Acompanhamento, Encerrado).
- No cabeçalho do curso ficam o botão "Avaliações" com a contagem, a média "10,0", "Reabrir curso" e, só no coordenador, "Professores (1)".
- Abaixo do cabeçalho, as abas "Módulos | Avaliações do curso".
- Os módulos aparecem em linhas compactas.
- O painel "Avaliações do curso" mostra:
  - a avaliação mais recente, com autor, data e hora, nota "/10", pontos positivos, pontos de melhoria e observações;
  - o "Histórico do curso", com Avaliação 03 Aprovada, 02 Devolvido e 01 Reprovada, cada uma com data e motivo.

Texto do prompt, como o usuário enviou:

---

AJUSTE UX/UI — HISTÓRICO DE AVALIAÇÕES DO CURSO
Analise e implemente a melhoria nas telas de Professor e Coordenador, substituindo os painéis permanentes de avaliação do coordenador por um acesso compacto no cabeçalho do curso, conforme a referência visual apresentada.
Ajustes solicitados

1. Remover os painéis expandidos de avaliação que atualmente ocupam espaço nas duas telas.
2. Criar um botão Avaliações, com ícone adequado, indicador de quantidade de registros e destaque visual quando houver uma nova devolução.
3. Ao clicar, abrir um modal com histórico cronológico das avaliações, contendo autor, data, nota, situação, pontos positivos, pontos de melhoria, observações e motivo de devolução.
4. Permitir ao Coordenador consultar e editar avaliações conforme as permissões existentes.
5. Permitir ao Professor consultar o histórico completo, sem acesso às ações administrativas.
6. Preservar todas as avaliações anteriores, sem sobrescrever registros históricos.
7. Reorganizar o espaço liberado, dando maior destaque aos módulos e à navegação do curso.

Regras obrigatórias

* Reutilizar o design system, componentes, cores, ícones e padrões visuais existentes no CodeRyse.
* Manter consistência visual entre Professor e Coordenador.
* Preservar regras de negócio, permissões, dados, APIs e histórico existente.
* Garantir responsividade Web/Desktop/Mobile.
* Não criar estruturas duplicadas ou alterar funcionalidades não relacionadas.

Processo de execução
Antes de modificar qualquer código, analise a implementação atual, identifique componentes, APIs, banco de dados e impactos da mudança. Apresente um relatório breve com arquivos envolvidos, riscos e planejamento.
Somente após a análise, implemente os ajustes e execute testes de regressão, verificando especialmente histórico, permissões, edição de avaliações e fluxo de devolução/reenvio do curso.
Prioridade: preservar integralmente o funcionamento atual, sem regressões.

---

## Notas para a execução (contexto do que já existe)

- O feedback do coordenador foi feito em 29/11 (commit 870361e, já no ar). Pontos principais:
  - tabela `FeedbacksCurso` com Momento Encerramento ou Devolução, nota, pontos positivos, pontos de melhoria, observações e motivo da devolução;
  - `GET /Cursos/{id}/feedbacks` e `PUT /Cursos/{id}/feedbacks/{feedbackId}`, este só pelo autor;
  - no front: `BlocoAvaliacaoCoordenador.jsx`, usado em `SecaoConteudosProfessor.jsx` e em `PainelCursoGestao.jsx`.
- Esses são os "painéis expandidos" que o prompt pede para trocar pelo botão + modal.
- **Atenção à regra 6** (não sobrescrever o histórico): hoje o PUT edita o registro no lugar. Na análise, decidir com o usuário se a edição continua assim ou se vira um registro novo.
- A referência mostra situações "Aprovada" e "Reprovada", que hoje não existem como Momento; hoje só existem Encerramento e Devolução. A análise precisa dizer como mapear, sem criar regra nova sem aprovação.
- Ainda **não aplicado**: primeiro o relatório de análise, depois a aprovação do usuário.
