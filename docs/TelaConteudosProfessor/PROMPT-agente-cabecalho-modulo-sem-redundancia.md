# Prompt: tela do módulo — cabeçalho sem repetir "Módulo" e número do módulo maior (só visual)

## Pedido do usuário (2026-11-25, print de Acadêmico › Conteúdos › Módulo 1, professor)

1. **Informação redundante:** o cabeçalho mostra **"MÓDULO 01"** (rótulo) e logo abaixo **"Módulo 1"** (título). Ou seja, cita duas vezes que é o módulo, e o número também já está no quadrado "01".
2. **Ícone do número do módulo pequeno:** o quadrado "01" tem cerca de 30px, enquanto os ícones dos itens logo abaixo têm cerca de 48px.

## Onde está (verificado)

- **`frontend/src/components/PainelItensModulo.jsx`** ≈ linhas 46–63. O cabeçalho tem:
  - `<NumeroModulo indice={moduloIndice} />`;
  - `<span class="painel-itens-modulo__rotulo-modulo">Módulo {NN}</span>`, que é o rótulo repetido;
  - `<h2 class="painel-itens-modulo__titulo">{moduloTitulo} · {resumoModulo} · N rascunhos</h2>`;
  - a pílula **"{N} itens"**, que **também repete** o resumo "3 conteúdos · 2 quizzes";
  - o botão "Selecionar".
- **`components/NumeroModulo.jsx`:** o quadrado com o número. Já tem o texto "Módulo" **visualmente oculto** para o leitor de tela, então o nome acessível "Módulo 01" não depende do rótulo visível.
- **CSS (`styles/workspace.css`):**
  - `.conteudos-modulo__numero` (≈ linha 6733): tamanho `var(--coluna-icone-conteudo, 2.25rem)`, fonte 0.8rem;
  - `.painel-itens-modulo__cabecalho .conteudos-modulo__numero` (≈ linha 10178): força **`--coluna-icone-conteudo: 1.875rem`**, que é o que deixa o quadrado pequeno.
- O `PainelItensModulo` é usado pelas telas do **Professor, Coordenador/Admin e Aluno** (`TelaModuloGestaoProfessor`, `TelaModuloGestao`, `TelaModuloGestaoAluno`). A correção vale para as três, mantendo a consistência.

## Tarefa

1. **Remover o rótulo visível "Módulo NN"** (`painel-itens-modulo__rotulo-modulo`) do cabeçalho.
   - O número continua no quadrado.
   - O nome acessível continua "Módulo 01 – {título}", por causa do texto oculto do `NumeroModulo` + o `h2`.
   - Remover o CSS do rótulo, se ficar sem uso.
2. **Remover a pílula "{N} itens"**, porque o resumo "3 conteúdos · 2 quizzes" ao lado do título já diz a mesma coisa.
   - Se algum teste ou leitor de tela depender dela, mover a contagem para o `aria-label` do cabeçalho ou da lista.
   - "Selecionar" continua à direita.
3. **Quadrado do número maior**, em `.painel-itens-modulo__cabecalho .conteudos-modulo__numero`:
   - `--coluna-icone-conteudo` de 1.875rem para **2.75rem** (≈ 44px, perto dos 48px dos ícones dos itens);
   - fonte de **1rem**, peso 800;
   - raio `var(--raio-md)`;
   - manter o fundo e a borda roxos de hoje.
   - O título fica centralizado verticalmente com o quadrado.
4. **Título e resumo**, sem mudar o conteúdo: `{título}` em destaque e, ao lado, `· 3 conteúdos · 2 quizzes` (e `· N rascunhos` para o professor), como hoje.

**Não alterar:**
- o cabeçalho do curso acima;
- os itens da lista;
- os botões do topo ("Visualizar como aluno", "Adicionar Quiz", "Novo conteúdo");
- o breadcrumb;
- a lista de módulos da tela anterior (lá o quadrado e os tamanhos continuam como estão).

## Testes (Vitest)

- **Rótulo:** o `PainelItensModulo` **não** mostra mais o texto visível "Módulo 01" fora do quadrado; o nome acessível do quadrado continua "Módulo 01".
- **Pílula:** não renderiza mais "{N} itens"; o resumo "3 conteúdos · 2 quizzes" continua.
- **Testes existentes:** ajustar os testes de `PainelItensModulo`, `TelaModuloGestao`, `TelaModuloGestaoProfessor` e `TelaModuloGestaoAluno` que procuravam o rótulo ou a pílula.

## Critérios de aceite

Verificar no app real (127.0.0.1:5173), como professor, em Acadêmico › Conteúdos › Módulo 1:

- **Cabeçalho do módulo:**
  - o quadrado **"01" maior** (≈ 44px);
  - ao lado, só **"Módulo 1 · 3 conteúdos · 2 quizzes"**, sem o "MÓDULO 01" em cima e sem a pílula "5 itens";
  - "Selecionar" à direita.
- **Outros perfis:** o mesmo cabeçalho como coordenador/Admin e na tela do módulo do aluno.
- `npm test` (web) e o lint sem erros novos.
