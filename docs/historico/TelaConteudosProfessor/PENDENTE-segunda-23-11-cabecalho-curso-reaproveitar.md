# PENDENTE para segunda-feira, 23/11/2026: reaproveitar o cabeçalho do curso em outras telas

**Pedido do usuário (19/11/2026):** verificar a viabilidade de reaproveitar o **cartão de cabeçalho do curso** da tela do módulo em outros lugares. É o cartão com:
- ícone ou capa à esquerda;
- nome do curso e descrição;
- barra de progresso com a %;
- selo no canto, por exemplo "64% publicado · 4 rascunhos".

Ele aparece no print do professor em Acadêmico › Conteúdos › Fundamentos da Web Moderna.

## O que já foi levantado (19/11)

- **Componente:** `frontend/src/components/CartaoCursoModulo.jsx`.
  - Props: `curso` (usa `titulo`, `descricao` e `imagemUrl`), `percentual` e `selo`.
  - Já foi feito genérico: quem chama decide o selo e a %.
  - Usa `BarraProgresso` e `Insignia`, que já existem.
- **Onde é usado hoje:** só em `TelaModuloGestaoProfessor.jsx` e `TelaModuloGestao.jsx` (tela do módulo).
- **Conflito para resolver primeiro:** o item 8 de `PROMPT-agente-tela-modulo-correcoes-1.md`, ainda não aplicado, **troca esse cartão por uma linha compacta na tela do módulo**, porque repetia a tela anterior.
  - Caminho provável: o cartão **grande** vai para a tela do **curso** (a lista de módulos), e a tela do módulo fica com a versão **compacta**.
  - Isso pede uma variante `compacto` no mesmo componente, sem criar dois componentes.
- **Ícone preto no print:** é a capa de 1×1 pixel preta do curso "Desenvolvimento Web Full Stack" (dado, não código). Trocar a capa na tela do curso.

## Telas candidatas (avaliar uma por uma na segunda)

| Tela | Arquivo | O que tem hoje | Selo e % sugeridos |
|---|---|---|---|
| Professor › Acadêmico › Conteúdos › **curso** (lista de módulos) | parte de lista de módulos do professor, a partir de `SecaoConteudosProfessor.jsx` | título + "64% publicado · Falta publicar: 4", com "Novo módulo" e "Visualizar como aluno" | "N% publicado · N rascunhos"; barra = % publicado |
| Coordenador/Admin › Cursos › **curso** | `PainelCursoGestao.jsx` | título, código, descrição, "Professores (N)" e 4 KPIs à direita | situação do curso; barra = progresso médio dos alunos; KPIs abaixo |
| **Aluno** › trilha de conteúdos do curso | `SecoesAluno.jsx`, junto com o pendente `docs/historico/TelaConteudosAlunos/PENDENTE-segunda-23-11-trilha-aluno-estilo-modulo.md` | cabeçalho próprio da trilha | "Curso em andamento"/"Concluído"/troféu "Certificado emitido"; barra = progresso do aluno |
| **Avaliações do curso** (gestão) | `TelaAvaliacaoGestao.jsx` | cabeçalho próprio | situação do curso ou nº de avaliações |
| Professor › **Progresso** (por curso) | `SecaoTurmasProfessor.jsx` (rotulada "Progresso") | lista por curso | progresso médio dos alunos |

## O que entregar na segunda

1. Imagem com o cartão aplicado nas telas candidatas (antes e depois), para o usuário escolher onde entra.
2. Decidir com ele, uma por vez:
   - em quais telas entra;
   - se a tela do módulo fica com a versão compacta (item 8);
   - onde ficam os botões de cada tela (no cartão ou acima).
3. Escrever o prompt: um componente só (`CartaoCursoModulo`, talvez renomeado para algo como `CabecalhoCurso`), com a variante compacta e o selo e a % por perfil. Sem duplicar CSS.

## 28/11/2026: tela do curso do Admin/Coordenador APROVADA

Imagem aprovada: `cabecalho-curso-admin-proposta.png` (nesta pasta). Decidido:
- `PainelCursoGestao.jsx` (Admin e Coordenador) usa `CartaoCursoModulo` variante `medio` com `kpis`: rótulo "CURSO · {modelo}", título, linha "coordenação · N professores · preço · código", barra = progresso médio dos alunos com legenda "N% de progresso dos alunos" e selo da situação ao lado; KPIs Alunos, Certificados e Média (o KPI "Progresso" sai, a barra já mostra).
- Botões numa faixa abaixo do cartão: à esquerda "Próximo passo: …" (texto muda pela situação); à direita a ação principal da situação (primário) + no máximo uma secundária + `MenuAcoes` "Mais ações" (Editar curso, Foto de capa | Professores, Coordenador).
- Lista sem módulos: quadro de estado vazio (ícone, título, explicação), não só a linha de texto.
- Ainda falta: decidir as outras telas e escrever o prompt.
- 28/11: usuário escolheu levar o cabeçalho também para as 4 telas: Professor › curso (lista de módulos), Aluno › trilha do curso, Avaliações do curso, Professor › Progresso. Falta mostrar a imagem de cada uma antes de fechar.
- 28/11: imagens das 4 telas APROVADAS pelo usuário, `cabecalho-curso-{professor-curso,aluno-trilha,avaliacoes-curso,professor-progresso}-proposta.png`:
  - Professor › curso: rótulo "CURSO · {modelo}", barra = % publicado, selo situação, KPIs Módulos/Conteúdos/Rascunhos; faixa "Próximo passo" + Visualizar como aluno, Novo módulo, Concluir curso (primário).
  - Aluno › trilha: variante média no lugar da grande, KPIs Módulos concluídos/Conteúdos concluídos/Nota final (igual ao Progresso do aluno), selo certificado; "▶ Continuar" vai para a faixa abaixo do cartão; aviso de avaliação inalterado.
  - Avaliações do curso: rótulo "AVALIAÇÕES DO CURSO", barra = % publicadas, selo "Edição travada", KPIs Avaliações/Publicadas/Não publicadas; o aviso grande vira linha de dica.
  - Professor › Progresso: rótulo "PROGRESSO DO CURSO", barra = progresso médio, KPIs Alunos/Concluíram/Desempenho médio (substituem os 4 cartões); Exportar desempenho na faixa.
- 28/11: PROMPT escrito (`PROMPT-agente-cabecalho-curso-5-telas.md`) e APLICADO na mesma sessão, sem commit. Testes web 438. Conferido no app real com Admin, Coordenador, Professor e Aluno.
- 28/11: usuário apontou que faltava em Aluno › Avaliações › curso (`SecaoAvaliacoesAluno`, SecoesAluno.jsx): APLICADO o mesmo cartão (rótulo "Avaliações do curso", barra = respondidas, selo N disponíveis/Sem pendências, KPIs Avaliações/Disponíveis/Média das notas) + faixa com "Realizar/Refazer avaliação" na próxima disponível. Sem commit.
- 28/11: Avaliações do aluno: botão/dica de "Refazer" REMOVIDOS a pedido; cada linha mostra o selo "N tentativas liberadas" quando já respondida e ainda com tentativa. Faixa só aparece para avaliação nunca respondida (Realizar avaliação). Corrigida também a borda laranja da grade de Cursos do Coordenador (pegava Pago concluído à venda; agora só situação AguardandoCoordenador). Sem commit.
- 28/11 (rodada seguinte): Avaliações do aluno — selo grande trocado pela opção A ("· ↻ N tentativas" no texto cinza da linha) + check verde em Concluída. Cursos do coordenador — aviso laranja "N cursos aguardam você…" acima da grade (aba Ativos, só com curso aguardando) e, só para o coordenador, o selo vira "Concluído · aguardando seu encerramento" (grade e painel do curso). Sem commit.
- 28/11: linha da avaliação do aluno ganhou a nota logo após o título (separador discreto, "Nota X" verde >= 7, vermelha < 7; só quando há melhor nota corrigida). Sem commit.
- 28/11: quantidade de questões removida da linha da avaliação do aluno (fica no detalhe ao expandir). Sem commit.
