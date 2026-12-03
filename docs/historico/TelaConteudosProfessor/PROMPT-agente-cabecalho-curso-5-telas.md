# PROMPT para o agente: um só cabeçalho de curso em 5 telas (web)

**Data:** 28/11/2026. Layout **aprovado pelo usuário** nas 5 imagens desta pasta:

| Tela | Imagem (em cima = hoje, embaixo = aprovado) |
|---|---|
| Admin e Coordenador › Cursos › curso | `cabecalho-curso-admin-proposta.png` |
| Professor › Acadêmico › Cursos › curso (lista de módulos) | `cabecalho-curso-professor-curso-proposta.png` |
| Aluno › Acadêmico › Cursos › trilha do curso | `cabecalho-curso-aluno-trilha-proposta.png` |
| Professor › Acadêmico › Avaliações › curso | `cabecalho-curso-avaliacoes-curso-proposta.png` |
| Professor › Acadêmico › Progresso › curso | `cabecalho-curso-professor-progresso-proposta.png` |

Abra as imagens antes de começar. O "embaixo" de cada uma é o alvo. As frases e os números nas imagens são exemplos com dados do seed; use os dados reais de cada tela.

## Ideia

Todas essas telas passam a abrir com **o mesmo cartão de curso** que o aluno já vê em Progresso › curso: `frontend/src/components/CartaoCursoModulo.jsx`, **variante `medio` com `kpis`**. Esse cartão já existe e já é usado em `TelaModuloGestao.jsx`, `TelaModuloGestaoAluno.jsx` e `SecoesAluno.jsx`, linha ~430 (Progresso do aluno). Siga esse uso como modelo.

Ele tem:
- o ícone ou a capa;
- um rótulo pequeno em cima;
- o título;
- uma linha de descrição;
- a barra com legenda e o selo ao lado;
- os KPIs à direita, separados por linhas finas.

Logo abaixo do cartão entra uma **faixa de ações**. À esquerda fica uma frase curta de orientação (opcional). À direita ficam os botões: no máximo 1 primário, 1 ou 2 secundários e, quando sobrar, o menu "Mais ações".

Só o **site** (frontend). O app do celular e o servidor não mudam.

## 1. Componentes (sem duplicar CSS)

### 1.1 `CartaoCursoModulo.jsx`: duas props novas na variante `medio`, sem quebrar quem já usa

- **`rotulo`** (texto, padrão `"Curso"`): substitui o "Curso" fixo de `cartao-curso-modulo__rotulo`.
  - Exemplos: `"Curso · Gratuito"`, `"Avaliações do curso"`, `"Progresso do curso"`.
- **`seloElemento`** (nó React, opcional): quando vier, é desenhado no lugar da `Insignia` do `selo`, na mesma posição (`cartao-curso-modulo__selo-inline` com kpis, ou `cartao-curso-modulo__selo` sem kpis).
  - Serve para passar `<SeloSituacaoCurso curso={...} className="cartao-curso-modulo__selo-inline" />`, que tem cadeado e cor próprios.
  - Se vierem `selo` e `seloElemento` juntos, vale o `seloElemento`.

Não renomeie o componente nesta entrega.

### 1.2 Novo `frontend/src/components/FaixaAcoesCurso.jsx`

Props:
- `dica`: nó opcional, a frase da esquerda com ícone `TbInfoCircle`;
- `children`: os botões da direita.

Comportamento:
- Sem `dica` e sem `children`, não desenha nada.
- Sem `dica`, os botões ficam alinhados à direita.

CSS (no mesmo arquivo de estilos do `cartao-curso-modulo`, em `styles/workspace.css`):
- `.faixa-acoes-curso`: flex, espaço entre, `gap` 16px, `margin` 14px 0 10px.
- Dica: 13.5px, `--cor-texto-suave`, com `<strong>` em `--cor-texto-forte` e o ícone em `--cor-marca-clara`.
- Botões: flex com `gap` 10px.
- Abaixo de 768px, quebra em coluna, com os botões alinhados à esquerda e quebrando linha.

### 1.3 Menu "Mais ações"

Use o `MenuAcoes.jsx` que já existe, com `textoBotao="Mais ações"`, `varianteBotao="secundario"` e `divisor` entre os grupos. Não crie menu novo.

### 1.4 Estado vazio

Na lista de módulos vazia (Admin e Coordenador), o texto solto "Nenhum modulo cadastrado neste curso." vira um quadro:
- borda tracejada;
- ícone `TbBooks` num quadrado roxo-claro;
- título "Nenhum módulo neste curso";
- texto "Os módulos são criados pelo professor do curso. Quando ele publicar o primeiro, ele aparece aqui com o progresso dos alunos."

Se o `EmptyState` existente aceitar ícone, título e texto, use-o (estenda-o se precisar). Senão, crie uma variante nele. Não faça um componente paralelo.

## 2. Telas

### 2.1 Admin e Coordenador: `pages/workspace/PainelCursoGestao.jsx`

O `<header className="atividades-curso__cabecalho">` inteiro sai: título, subtítulo, a fila de 6+ botões, o `SeloSituacaoCurso` solto e `atividades-curso__kpis-compactos`. Entram o cartão e a faixa.

**Cartão** (`variante="medio"`):
- **Rótulo:** `Curso · {modelo}`. Use o `rotuloModeloCurso` que já existe, com a origem da conversão entre parênteses.
- **Descrição:**
  - Admin: `{Coordenação: nome | Sem coordenação} · {N professor(es)} · {preço formatado} · {código}`.
  - Coordenador: `{N professor(es)} · {código}`, mais ` · {descrição do curso}` se houver.
- **Barra:** `desempenho.progressoMedio`. Legenda: `"{N}% de progresso dos alunos"`. Sem desempenho, barra 0 e legenda `"—"`.
- **Selo:** `seloElemento={<SeloSituacaoCurso curso={curso} … />}`.
- **KPIs** (3):
  - Alunos (`TbUsers`);
  - Certificados, `"x de y"` (`TbCertificate`);
  - Média (`TbAward`, `formatGrade`, `"—"` sem nota).
- O KPI **Progresso sai**, porque a barra já mostra.

**Faixa:** mantenha **exatamente as mesmas condições** de hoje para mostrar cada ação (`podePublicarNoCatalogo`, `podeTirarDoCatalogo`, `podeGerenciarVenda`, `podeDevolverAoProfessor`, encerrar, reabrir, `pacoteTravadoNaVenda`, `salvandoCurso`…). O que muda é só onde cada uma fica:
- **Ações de ciclo de vida**, como botões na faixa: Atribuir coordenador (só quando falta coordenador), Encerrar curso, Publicar no catálogo, Gerenciar venda / Preparar para venda, Devolver ao professor, Tirar do catálogo, Reabrir curso.
  - **Primário:** só a primeira visível nesta ordem: Atribuir coordenador → Encerrar curso → Publicar no catálogo → Gerenciar venda (Pago).
  - As demais visíveis ficam como **secundárias**.
  - Na ordem da faixa, a secundária vem antes da primária e "Mais ações" fica por último, como na imagem.
- **Ações de cadastro**, no "Mais ações":
  - Admin: Editar curso, Foto de capa | divisor | Professores (N), Coordenador.
  - Coordenador: só Professores (N). Com um item só, mostre o botão secundário "Professores (N)" direto, sem menu.
- **Dica** (esquerda), conforme a situação de `lib/situacaoCurso.js`:
  - Sem coordenador (Admin): **Próximo passo:** atribua um coordenador para o curso seguir.
  - Aguardando coordenador:
    - para o Coordenador: **Próximo passo:** o professor concluiu o curso. Revise e encerre, ou devolva ao professor;
    - para o Admin: Aguardando o coordenador encerrar o curso.
  - Encerrado, Gratuito: **Próximo passo:** o curso foi encerrado. Publique no catálogo ou prepare para venda.
  - Encerrado, Pago: **Próximo passo:** prepare a venda do curso.
  - Situações sem ação esperada (em andamento, à venda, no catálogo…): sem dica.
- O `title` explicativo de "Reabrir curso" travado continua.

**Lista vazia de módulos:** o estado vazio do item 1.4.

As abas Módulos e Avaliações do curso, a lista, os modais e o `erroDesempenho` não mudam.

### 2.2 Professor › curso: `pages/workspace/SecaoConteudosProfessor.jsx` (~linha 1248)

O `<header className="atividades-curso__cabecalho">` (título, "N% publicado", "Falta publicar", botões) e as duas `InlineMessage tone="warning"` logo abaixo (sem coordenador, `motivoTrava`) são trocados pelo cartão e pela faixa.

**Cartão:**
- **Rótulo:** `Curso · {modelo}`.
- **Descrição:** `{Coordenação: nome | Sem coordenação} · {N professor(es)}`, com os dados que a tela já tem. Se algum não existir no objeto, mostre só o que houver; não busque no servidor.
- **Barra:** `percentualPublicado`. Legenda: `"{N}% publicado"`.
- **Selo:** `SeloSituacaoCurso` **sempre** (hoje só aparece em alguns casos).
- **KPIs:**
  - Módulos (`TbListDetails` ou parecido);
  - Conteúdos (itens não arquivados do curso, `TbFileText`);
  - Rascunhos (`totalRascunhosCurso`, `TbPencil`).

**Faixa:**
- **Botões:**
  - "Ver arquivados (N)" (quando houver), secundário;
  - "Visualizar como aluno", secundário;
  - "Novo módulo" (quando não travado), secundário (deixa de ser verde);
  - "Concluir curso" (mesmas condições, mesmo `disabled` e mesmo `title` de hoje), primário.
- **Dica**, em ordem de prioridade:
  1. edição travada → `motivoTrava`;
  2. falta coordenador para concluir → "Este curso ainda não tem coordenador. Peça ao Admin para atribuir um coordenador antes de concluir.";
  3. há rascunhos → **Próximo passo:** publique os rascunhos que faltam, com o link-botão "Falta publicar: N", que chama `irParaPrimeiroRascunho` como hoje;
  4. tudo publicado e pode concluir → **Próximo passo:** tudo publicado. Quando o curso estiver pronto, conclua e envie ao coordenador.;
  5. senão, sem dica.

### 2.3 Aluno › trilha: `pages/workspace/SecoesAluno.jsx`, `TelaCursoAluno` (~linha 2050)

Troque o `CartaoCursoModulo` **grande** pelo **médio com KPIs**, igual ao da tela Progresso › curso do aluno (mesmo arquivo, ~linha 430).

Extraia para um helper único os KPIs que essa tela já monta: Módulos concluídos, Conteúdos concluídos e Nota final (com a regra `temAvaliacaoFormal`). As duas telas devem usar o mesmo helper. Se a trilha não tiver algum dado pronto, calcule a partir de `modulosComEstado` / `curso` sem chamada nova. Se a nota não estiver disponível ali, mostre `"—"`.

- **Rótulo:** `Curso · {modelo}` (só "Curso" se o modelo não vier no objeto).
- **Legenda:** `"{N}% do curso concluído"`.
- **Selo:** `obterSeloCursoAluno` como hoje.
- **Descrição:** a descrição do curso, se houver.
- O botão **"▶ Continuar: {próximo item}"** sai do `extra` do cartão e vai para a `FaixaAcoesCurso` logo abaixo (primário, sem dica). Ele só aparece quando houver próximo item, como hoje.
- **O aviso de avaliação liberada (`AvisoAvaliacaoLiberada`) não muda**, nem de lugar nem de texto (decisão antiga do usuário).

Se a prop `extra` deixar de ser usada por todos, remova-a do componente e do CSS (`cartao-curso-modulo__selo-e-extra`). Só faça isso se `grep` mostrar zero usos.

### 2.4 Professor › Avaliações › curso: `pages/workspace/SecaoAvaliacoesProfessor.jsx` (~linha 464)

O `<header>` (título + "Nova avaliação") e a `InlineMessage` de edição travada são trocados pelo cartão e pela faixa.

**Cartão:**
- **Rótulo:** `"Avaliações do curso"`.
- **Descrição:** `"Provas, quizzes e exercícios do curso"`.
- **Barra:** publicadas ÷ total de `avaliacoesDoCursoAtivo`. Legenda: `"{p} de {t} publicadas"`; com 0 avaliações, `"Nenhuma avaliação ainda"` e barra 0.
- **Selo:** se `edicaoTravadaCursoAtivo`, `Insignia` variante `aviso` com `TbLock` e texto "Edição travada". Senão, `SeloSituacaoCurso`.
- **KPIs:**
  - Avaliações (`TbTrophy`);
  - Publicadas (`TbCircleCheck`);
  - Não publicadas (total − publicadas, `TbFileText`).

**Faixa:**
- **Dica:** `motivoTravaEdicao(curso)` quando travada.
- **Botão:** "Nova avaliação", primário, quando não travada. Mantenha o ícone `+` com a animação de hoje.

`SlideAvaliacoes` e o resto não mudam. A tela de avaliações do Coordenador/Admin (`TelaAvaliacaoGestao.jsx`) **fica fora** desta entrega.

### 2.5 Professor › Progresso › curso: `pages/workspace/SecaoTurmasProfessor.jsx` (~linha 146)

O `<header>` (título + "Exportar desempenho") e `<IndicadoresDesempenhoCurso>` (os 4 cartões grandes) são trocados pelo cartão e pela faixa.

**Cartão:**
- **Objeto `curso`:** `{ titulo: cursoSelecionado.cursoTitulo, descricao, imagemUrl }`. Use a capa se o objeto tiver; se não tiver, fica o ícone padrão.
- **Rótulo:** `"Progresso do curso"`.
- **Descrição:** `"{N} turma(s) · {N} módulos"`, com o que o objeto tiver.
- **Barra:** `progressoMedio`. Legenda: `"{N}% de progresso médio dos alunos"`.
- **Selo:** situação do curso, se o objeto tiver os campos; senão, sem selo.
- **KPIs:**
  - Alunos (`totalAlunos`);
  - Concluíram (`percentualConclusao`, `formatPercent`);
  - Desempenho médio (`formatGrade`, `"—"` sem nota).

**Faixa:** "Exportar desempenho", secundário, com o mesmo `disabled` e o mesmo texto "Gerando Excel..." de hoje. Sem dica. O `erroExportacao` continua logo abaixo.

Se `IndicadoresDesempenhoCurso.jsx` ficar sem uso (hoje só esta tela usa), apague o componente e o teste dele.

## 3. O que NÃO fazer

- Não mudar o servidor, o app do celular nem regras de quem pode o quê: só o lugar e o peso visual dos botões.
- Não mudar a tela do módulo (`TelaModuloGestao*`): ela já usa o cartão médio.
- Não mexer na lista de cursos do Admin (sugestões ainda sem decisão).
- Não usar `VITE_DEMO_MODE` para conferir.

## 4. Testes e conferência

- Atualize os testes que procuram os botões e textos antigos (vitest). Acrescente:
  - `CartaoCursoModulo`: `rotulo` e `seloElemento`;
  - `FaixaAcoesCurso`: sem nada → não desenha; com dica; sem dica;
  - `PainelCursoGestao`: a regra do botão primário (Atribuir coordenador > Encerrar > Publicar > Gerenciar venda) e o "Mais ações" do Admin;
  - helper de KPIs do aluno.
- Rode `npm test` em `frontend/` (todos verdes; hoje são 431) e `npm run lint` nos arquivos tocados.
- Confira no app real (API 5000, gateway 4000, Vite 5173) com os usuários do seed, nas 5 telas, comparando com as imagens:
  - Admin: curso encerrado Gratuito, curso sem coordenador e curso à venda;
  - Coordenador: curso aguardando coordenador;
  - Professor: curso com rascunho e curso travado;
  - Aluno: curso em andamento (com "Continuar") e curso com certificado;
  - Larguras 1440 e 1024 (os KPIs descem para baixo do texto abaixo de 1200px; isso já existe no CSS).
- Commit só quando o usuário pedir.
