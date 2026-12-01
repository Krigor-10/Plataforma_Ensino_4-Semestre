# Auditoria geral — UX writing, ortografia, semântica e botões (29/11/2026)

**Escopo:** site (React, `frontend/src`), app do celular (Expo, `mobile/src`) e mensagens do servidor que chegam ao usuário (`Services/`, `Controllers/`, `Common/`).
**Situação:** somente análise. **Nenhum arquivo de código foi alterado.** As correções só começam com a sua aprovação, fase por fase.
**Método:**
- **Textos:** extração automática de todos os textos visíveis (textos entre tags JSX, props como `titulo`/`placeholder`/`aria-label`, toasts, mensagens de erro e de notificação), cruzada com uma lista de ~170 palavras que exigem acento.
- **Botões:** leitura de todo `<Botao>` e `<button>` do site (variante, texto, ícone, se está em rodapé de modal) e dos botões do app.
- **Conferência manual:** dos casos críticos, no código.
- **Ressalva:** os números de texto são **aproximados**. A busca automática não pega erro de concordância nem frase ambígua, e pode deixar passar alguma palavra.

---

## 1. Números gerais

| Item | Site | App | Servidor | Total |
|---|---|---|---|---|
| Arquivos de interface inspecionados | 120 (39 páginas/seções, 45 componentes, hooks e libs) | 75 (16 telas, 34 componentes, libs) | 113 | **308** |
| Textos visíveis analisados | 1.557 | 443 | 444 | **2.444** |
| Textos com erro de acentuação (revisado após o exemplo do usuário, ver §11) | ~560 | ~30 | 380 | **~970** |
| Palavras sem acento (ocorrências, revisado) | ~810 | ~40 | 703 | **~1.550** |
| Palavras montadas em pedaços com grafia errada | 4 | 1 | — | **5** |
| Botões analisados | 388 (228 `<Botao>` + 160 `<button>`) | 40 `<Botao>` + linhas tocáveis | — | **428+** |
| Rodapés de modal | 47 | 2 modais de confirmação | — | 49 |
| Inconsistências visuais de botão | 46 | 3 | — | **49** |

**Leitura rápida:**
- ~~O app do celular está quase limpo no texto (12 textos).~~ **Corrigido na revisão (§11):** o app tem ~30 textos com erro (ex.: "Disponivel", "Concluido", "Avaliacoes pendentes", "Nao iniciado").
- O problema de acento está concentrado em dois lugares:
  - **site**: no assistente de quiz/avaliação, nas telas do aluno e nos cadastros;
  - **servidor**: 380 mensagens de erro que aparecem em toasts, como "Nao foi possivel…" e "Avaliacao nao encontrada.".
- Nos botões, o problema mais grave é de **cor trocada nos modais de confirmação**, não de botão "apagado".

---

## 2. Achados críticos (podem levar o usuário a errar)

| # | Localização | Problema | Tipo | Criticidade | Correção proposta |
|---|---|---|---|---|---|
| C1 | **10 modais de exclusão/inativação no site** (lista abaixo) | "Cancelar" em **vermelho** (`perigo`) e a confirmação destrutiva em **verde** (`sucesso`) — as cores dizem o contrário da ação. Ex.: "Excluir conteúdo" → `perigo:Cancelar | sucesso:Confirmar exclusão` | UI | **Crítico** | Cancelar neutro (`fantasma`); confirmação destrutiva em `perigo` com ícone de lixeira/bloqueio |
| C2 | `SecaoMatriculas.jsx:154-158` (aluno, "Desistir da compra") | "Não" em vermelho, "Sim, desistir" em **verde** | UI | **Crítico** | "Não" neutro; "Sim, desistir" em `perigo` |
| C3 | App: `mobile/src/components/ModalConfirmarSaida.jsx` (padrão `varianteCancelar="perigo"`, `varianteConfirmar="sucesso"`), usado em `QuizModal.jsx:406`, `PerfilScreen.jsx:326`, `AlunoWorkspace.jsx:245` | "Continuar avaliação" (a ação segura) em **vermelho**; "Sair da avaliação" e "Sair" (da conta) em **verde** | UI | **Crítico** | Ação segura neutra/primária; sair em `perigo` (igual ao site, que já faz certo no logout) |
| C4 | Site, lote de alunos (`SecaoAlunos.jsx:901`) | Na inativação em lote, **os dois botões ficam vermelhos** (Cancelar e Confirmar inativação) | UI | Alto | Cancelar neutro |

**Modais do C1** (todos com Cancelar vermelho e confirmação verde):
1. Excluir módulo (`ModaisModulo.jsx:43`);
2. Excluir questão (`AssistenteQuizAvaliacao.jsx:1523`);
3. Remover imagem (`AssistenteQuizAvaliacao.jsx:1544`);
4. Excluir avaliação (`SecaoAvaliacoesProfessor.jsx:569`);
5. Excluir conteúdo (`SecaoConteudosProfessor.jsx:839`);
6. Excluir quiz (`SecaoConteudosProfessor.jsx:861`);
7. Desvincular professor (`BlocoProfessoresCurso.jsx:95`);
8. Inativar professores em lote (`SecaoProfessores.jsx:665`);
9. Inativar coordenadores em lote (`SecaoCoordenadores.jsx:698`);
10. Excluir/Arquivar selecionados na tela do módulo do professor (`TelaModuloGestaoProfessor.jsx:719`, mesmo modal para publicar, voltar a rascunho, arquivar e excluir em lote).

**O que já está certo e serve de modelo:** "Inativar acesso" e "Revogar certificado" (`SecaoAlunos.jsx:807/841`) usam `fantasma:Cancelar | perigo:Inativar/Revogar`; o logout do site (`WorkspaceScreen.jsx:944`) usa Cancelar neutro e Sair vermelho.

---

## 3. Botões e modais (UI)

### 3.1 Sistema atual (design system existente)

- **Site** — `components/Botao.jsx` + `styles/componentes.css` (`.botao--primario | secundario | fantasma | perigo | sucesso`, tamanhos `pequeno | grande | bloco`), com ajustes do tema claro em `styles/base.css:242-280`. Foco visível (`:focus-visible`) e estado desabilitado já existem.
- **App** — `mobile/src/components/Botao.jsx` com **o mesmo vocabulário** de variantes (mais `aviso`).
- **Segundo padrão paralelo:** `.button / .button--primary | secondary | danger` em `styles/base.css:448-500`, usado **só** no modal de sair da conta (`WorkspaceScreen.jsx:940-948`).

Uso das variantes no site: primário 71, secundário 51, perigo 50, fantasma 30, sucesso 20, expressão 4, sem variante 2.

### 3.2 Problemas encontrados

| # | Localização | Problema | Tipo | Criticidade | Correção proposta |
|---|---|---|---|---|---|
| B1 | **28 rodapés de modal** (ex.: Novo curso, Editar curso, Foto de capa, Coordenador do curso — `SecaoCursos.jsx:633/677/723/758`; Novo/Editar conteúdo `SecaoConteudosProfessor.jsx:883`; Editar professor/coordenador; Concluir curso `SecaoConteudosProfessor.jsx:1335`; "Antes de começar" `SecoesAluno.jsx:971`; Fechar em `PreviaTrilhaAluno.jsx:98`, `PublicHome.jsx:154`, detalhes de professor/coordenador) | **Cancelar / Fechar / Voltar em vermelho** (`perigo`) numa ação que não destrói nada; compete com o botão principal e confunde com ação destrutiva | UI | **Alto** | Cancelar/Fechar = `fantasma` (padrão já usado em 8 modais, ex. `PainelCursoGestao`, `BlocoAvaliacaoCoordenador`) |
| B2 | Rodapés de confirmação | Mesma ação "confirmar" ora **verde** (`sucesso`, 12 modais), ora **roxa** (`primario`, 20 modais) | UI | Médio | Regra única: `primario` para confirmar/salvar; `sucesso` só quando o resultado é positivo para o aluno (ex.: "Reativar", "Concluir compra") — decidir com você |
| B3 | `.botao--secundario` e `.botao--fantasma` (tema escuro) | Pouco contraste com o fundo do card — já registrado em `docs/auditorias/PENDENTE-revisao-botoes-sem-destaque.md` (ex.: "Editar curso", "Professores (N)") | UI | Alto | Ajustar a variante global (fundo, borda e hover) nos dois temas, não tela a tela |
| B4 | `PainelCursoGestao.jsx:934` e `ModalPrepararVenda.jsx:154` | "Tirar do catálogo" / "Tirar da venda" em roxo primário | UI | Médio | `perigo` suave (é reversível, mas tira o curso de quem ainda não comprou) |
| B5 | `ModalPrepararVenda.jsx:151` | "Salvar sem publicar" em secundário ao lado de "Publicar" primário — ok; mas "Cancelar" está vermelho (B1) | UI | Baixo | Entra no B1 |
| B6 | `SecoesAluno.jsx:1048` (fim da avaliação) | Modal sem ação destacada: "Voltar às avaliações" fantasma + "Refazer avaliação" secundário | UI | Baixo | "Voltar às avaliações" primário (é o caminho natural) |
| B7 | `WorkspaceScreen.jsx:940-948` | Modal de sair da conta usa o **padrão paralelo** `.button--*` | UI | Médio | Trocar por `<Botao>` (`fantasma` + `perigo`), sem mudar os handlers |
| B8 | `TelaModuloGestaoProfessor.jsx:573/577` | "Gerar quiz com IA" e "Adicionar Quiz" sem variante (cor vem de classe própria `.atividades-curso__adicionar--quiz/--ia`) | UI | Baixo | Manter (exceção já aprovada), só documentar |
| B9 | "Inativar selecionados" (`SecaoAlunos.jsx:506`, `SecaoCoordenadores.jsx:498`, `SecaoProfessores.jsx:461`) | Em secundário — aceitável porque abre confirmação; a confirmação é que precisa ser vermelha (C1) | UI | Baixo | Manter |
| B10 | App: ações em texto ("Ler ›", "Rever ›", "Ver revisão ›" em `ConteudosScreen.jsx`) | Parecem link, mas a **linha inteira é tocável** — clicabilidade evidente | UI | Baixo | Manter |

**Pontos positivos:**
- **Os 30 botões só com ícone do site têm `aria-label` ou `title`.**
- Os modais destrutivos têm confirmação.
- Os estados de hover, foco e desabilitado existem nas variantes.

---

## 4. Textos (UX writing)

### 4.1 Ortografia e acentuação

| # | Localização | Problema | Tipo | Criticidade | Correção proposta |
|---|---|---|---|---|---|
| T1 | **Menu lateral e trilha de navegação** — `frontend/src/data/appConfig.js:16-17` | "Avaliacoes" e "Matriculas" (aparecem em **todas** as telas de Professor, Aluno e Admin) | Texto | **Alto** | "Avaliações", "Matrículas" — só o `label`; a `key` (rota) **não muda** |
| T2 | Abas e títulos da tela do curso (`PainelCursoGestao.jsx`: "Modulos", "Avaliacoes do curso", "Secoes do curso", "Opcoes para …") | Sem acento em texto e em `aria-label` | Texto | Médio | Acentuar |
| T3 | **Mensagens do servidor** (380 textos) — mais frequentes: `AvaliacaoService.cs` (125), `AvaliacoesController.cs` (91), `CursosController.cs` (62), `CursoService.cs` (48) | "Nao foi possivel…", "Avaliacao nao encontrada.", "Apenas o coordenador responsavel…" aparecem **direto no toast** | Texto | **Alto** (volume) | Acentuar as mensagens (só o texto; tipos de exceção e códigos HTTP não mudam) |
| T4 | Assistente de quiz/avaliação (`AssistenteQuizAvaliacao.jsx`, 71 ocorrências; `AssistenteGeracaoIA.jsx`, 34) | "Titulo *", "Excluir questao", "Esta acao nao pode ser desfeita", "Confirmar exclusao" | Texto | Médio | Acentuar |
| T5 | Telas do aluno (`SecoesAluno.jsx`, 58) | "Iniciar avaliacao", "Proxima questao", "Voce ja usou todas as tentativas…", "Voltar as avaliacoes" (crase) | Texto | Médio | Acentuar e corrigir crase ("Voltar às avaliações") |
| T6 | Cadastro e login (`CadastroScreen.jsx` 22, `LoginScreen.jsx` 8; app `LoginScreen.jsx` 6) | "Endereco", "Nao ha cursos disponiveis…", "instrucoes de recuperacao" | Texto | Médio | Acentuar (são as primeiras telas que o usuário vê) |
| T7 | `lib/pageMetadata.js:29` | Título da aba do navegador: "Pagina nao encontrada" | Texto | Baixo | "Página não encontrada" |
| T8 | `components/ErrorBoundary.jsx:38` | "Recarregar pagina" | Texto | Baixo | "Recarregar página" |
| T9 | Demais arquivos do site (~40 arquivos com 1–20 ocorrências cada) | Mesmo padrão | Texto | Baixo | Acentuar |
| T10 | Mensagens novas desta semana (`Models/FeedbackCurso.cs`, `CursoService.cs`) | "A nota do curso deve ficar entre 0 e 10", "Informe a nota… avaliacao" | Texto | Baixo | Acentuar junto com o T3 |

Lista completa por arquivo e linha: anexo A (gerado pelo script, pode ser refeito a qualquer momento).

### 4.2 Nomenclatura e semântica

| # | Onde | Problema | Criticidade | Proposta (decidir com você) |
|---|---|---|---|---|
| N1 | Site × app × telas | **Conteúdo × Material × Aula** para a mesma coisa: módulo diz "6 conteúdos"; Progresso (29/11) diz "3 aulas"; desempenho diz "Materiais e avaliações"; app diz "conteúdos" | Médio | Escolher um termo (sugestão: **conteúdo**) |
| N2 | Admin | Menu **"Matrículas"** e tela **"Inscrições"**; aluno vê "Matrícula" | Médio | Escolher um termo por papel ou um só |
| N3 | Site × app | Iniciar avaliação: site "Iniciar avaliacao" (detalhe) e "Realizar avaliação" (faixa); app "▶ Iniciar avaliação" | Médio | Um rótulo só: "Iniciar avaliação" |
| N4 | Site × app | "Tentar de novo" (4 no site, 2 no app) × "Tentar novamente" (1 no site, 2 no app) | Baixo | Um só ("Tentar novamente") |
| N5 | Site × app | Menu do site "Dashboard" (inglês) × app "Início" | Baixo | "Início" ou "Painel" |
| N6 | Site | Maiúsculas misturadas: "Meus Cursos" × "Meus cursos" (trilha de navegação), "Meu Perfil" × "Meu perfil", "Catálogo de Cursos" × "Catalogo de cursos", "Adicionar Quiz" | Baixo | Padrão de frase (só a 1ª letra maiúscula) |
| N7 | Site | Fechar × Cancelar: 16 "Fechar" e 27 "Cancelar" — em geral correto (Fechar = só olhar; Cancelar = desistir de uma edição) | Baixo | Manter a regra e corrigir os casos fora dela |
| N8 | Glossário de ações (pedido) | Excluir 14 / Remover 5 / Arquivar 4 / Inativar 10 — **sem "Apagar/Deletar/Desativar"**; o uso atual já segue o glossário (Remover = tirar de uma lista, ex. alternativa/imagem; Excluir = definitivo) | — | Manter; registrar o glossário no relatório final |

### 4.3 Qualidade das mensagens

- **Mensagens genéricas são raras:**
  - "Erro inesperado": 1 (site);
  - "Algo deu errado": 2 (site);
  - "Ocorreu um erro interno ao processar a solicitação.": 1 (servidor, erro 500).
- **A maioria já diz o que falhou:** são 37 mensagens no formato "Não foi possível {ação} agora.".
- **Falta o "o que fazer"** em parte delas.
  - Ex.: "Não foi possível exportar o desempenho agora." poderia terminar com "Tente de novo em alguns minutos.".
  - Proposta: acrescentar só onde houver um próximo passo real, sem mexer em todas.
- **Erros de configuração não chegam ao usuário**, e por isso ficam fora. Ex.: `ArmazenamentoArquivoBlobService.cs:23`, "AzureStorage:ContainerName nao foi configurado…".

---

## 5. Componentes compartilhados que precisam de correção

| Componente | O que muda | Efeito |
|---|---|---|
| `styles/componentes.css` (`.botao--secundario`, `.botao--fantasma`) + `styles/base.css` (tema claro) | Contraste/destaque (B3) | Todas as telas do site |
| `mobile/src/components/ModalConfirmarSaida.jsx` | Variantes padrão (C3) | Sair da conta e sair da avaliação no app |
| `frontend/src/data/appConfig.js` | Rótulos do menu (T1) | Menu e trilha de navegação |
| `components/ModaisModulo.jsx`, `BlocoProfessoresCurso.jsx` | Rodapés (C1/B1) | Admin, Coordenador e Professor |
| `lib/trilhaConteudos.js` + `TelaModuloGestaoProfessor.jsx` | Botão de confirmação do lote conforme a ação (excluir/arquivar = `perigo`) | Professor |

## 6. Arquivos que serão modificados (estimativa)

- **Fase 1 (texto):**
  - site: ~45 arquivos `.jsx`/`.js`;
  - app: ~12 arquivos;
  - servidor: ~30 arquivos `.cs` (só o texto das mensagens);
  - testes que conferem texto: ~25 no servidor (`.Message`), ~20 no site, ~4 no app.
- **Fase 2 (botões):** `componentes.css`, `base.css`, `Botao.jsx` só se precisar.
- **Fase 3 (modais):**
  - site: os 10 modais do C1, os 28 do B1, `SecaoMatriculas.jsx` (C2), `WorkspaceScreen.jsx` (B7), `PainelCursoGestao.jsx`/`ModalPrepararVenda.jsx` (B4);
  - app: `ModalConfirmarSaida.jsx` (C3).

## 7. Riscos

1. **Testes que conferem texto exato.** Os testes precisam ser atualizados junto, senão quebram. Isso já é esperado, não é regressão.
2. **Texto que também é valor interno.**
   - Nunca mexer em: `key`/rota do menu; valores de enum (`"Encerramento"`, `"AvaliacaoPendente"`…); textos comparados no código (ex.: `disponibilidade.label === "Concluida"` em `SecoesAluno.jsx`).
   - Esse último exige trocar a **comparação** junto, ou deixar o rótulo de fora.
3. **Mensagens do servidor comparadas por conteúdo.**
   - Na busca de hoje, nenhum código do site ou do app compara `err.message` com `includes`/`startsWith`.
   - Os erros de envio de avaliação usam `codigo` (`ErroEnvioAvaliacaoException`), não o texto.
   - Mesmo assim, vou conferir cada mensagem antes de trocar.
4. **App do celular:** o que mudar só chega ao aluno com um build EAS novo.
5. **Cor de botão:** ao trocar `perigo` por `fantasma` no Cancelar, nada muda em evento, handler ou `disabled` (só a prop `variante`).

## 8. Estimativa de esforço

| Fase | Esforço |
|---|---|
| 1 — Textos (site + app + servidor + testes) | 1 a 1,5 dia (grande parte mecânica, com revisão manual de cada troca) |
| 2 — Variantes globais de botão (com imagens para você escolher) | 0,5 dia |
| 3 — Modais e pop-ups (C1–C4, B1, B2, B4, B6, B7) | 0,5 dia |
| 4 — Validação (desktop, tablet, celular, tema escuro e claro, testes) | 0,5 dia |

## 9. Estratégia de testes e prevenção de regressões

- **Automatizado:** rodar as três suítes (servidor 615, site 459, app 254) ao fim de cada fase, e atualizar só as asserções de texto que mudarem.
- **Script de conferência:** rodar de novo a extração da auditoria depois da Fase 1, para medir quanto sobrou. Meta: 0 nas palavras da lista, fora as exceções justificadas.
- **Busca de usos internos:** antes de trocar cada texto, buscar se ele aparece numa comparação (`===`, `includes`, `startsWith`) no site, no app ou no servidor.
- **Visual, no app real (127.0.0.1:5173) com os usuários do seed:**
  - abrir cada um dos modais do C1/B1;
  - conferir o menu nos 4 perfis;
  - conferir no tema escuro e no claro, a 1440px e a 375px;
  - no app, conferir pelo Expo web.
- **Eventos:** nenhum `onClick`/`onPress`/`disabled` muda; a revisão do diff confere isso.

## 10. Planejamento de implementação (depois da sua aprovação)

- **Fase 1 — Textos:**
  1. menu (T1);
  2. mensagens do servidor (T3/T10);
  3. telas do site por perfil (T2, T4–T9);
  4. app (T6);
  5. nomenclatura (N1–N6), depois das suas escolhas, uma pergunta por vez.
- **Fase 2 — Botões:** imagem com 2–3 opções de `secundario`/`fantasma` no tema escuro e no claro → você escolhe → ajuste global.
- **Fase 3 — Modais:**
  1. regra de rodapé:
     - Cancelar/Fechar = `fantasma`;
     - confirmar = `primario`;
     - destrutivo = `perigo` com ícone;
     - `sucesso` só para resultado positivo;
  2. aplicar no C1–C4, B1, B2, B4, B6 e B7 (com imagem antes e depois antes de aplicar).
- **Fase 4 — Validação geral** e relatório final.

**Decisões que vou precisar de você (uma por vez, quando chegar a fase):**
1. N1 conteúdo × aula;
2. N2 matrícula × inscrição;
3. N5 Dashboard;
4. B2 verde × roxo na confirmação;
5. B3 opção visual do secundário/fantasma.

---

### Anexo A — como refazer as contagens

Scripts usados (somente leitura), na pasta temporária da sessão: `extrair_textos.py` (textos e acentos) e `botoes.py` (botões e rodapés de modal). Eles saem do repositório de propósito; se quiser, guardo uma cópia em `tools/auditoria-ux/`.

---

## 11. Revisão após o exemplo do usuário (29/11)

O print da tela **Avaliações do aluno** mostrou erros que a primeira busca **não pegou**:
- "Realizar avaliacao";
- "Avaliacoes publicadas pelos professores…";
- "3 avaliacaoes";
- "1 disponivel" e "0 disponiveis";
- "Disponivel" e "Sem pendencias".

Causas na busca, todas corrigidas numa segunda passada (`segunda_passada.py`):

| Lacuna da 1ª busca | Exemplo | Efeito |
|---|---|---|
| Títulos e descrições de seção usam as chaves `title`/`description` (eu procurava `titulo`/`descricao`) | `data/appConfig.js:141` "Realizar avaliacao", `:144` "Avaliacoes publicadas…" | **20 títulos e subtítulos de seção** (cabeçalho de todas as telas logadas) ficaram de fora |
| Palavras soltas em ramos de ternário e chaves como `badge`, `resumo`, `rodapeEsquerda` | `SecoesAluno.jsx:1478-1479` "disponivel", "Disponivel", "Sem pendencias"; app `AvaliacoesScreen.jsx:89` "Disponiveis"/"Concluidas", `ProgressoScreen.jsx:27-29` "Nao iniciado"/"Disponivel" | ~230 textos a mais no site e ~20 no app |
| Palavra **montada em pedaços** (`avaliaca${n === 1 ? "o" : "oes"}`) | `SecoesAluno.jsx:1477` e `SecaoAvaliacoesProfessor.jsx:460` geram **"avaliacaoes"** | Erro de grafia, não só de acento |

### 11.1 Palavras montadas em pedaços (grafia errada — criticidade **Alta**, aparecem em grades de curso)

| Local | Gera hoje | Correto |
|---|---|---|
| `frontend/src/pages/workspace/SecoesAluno.jsx:1477` (Avaliações do aluno) | "3 avaliacaoes" / "1 avaliacao" | "3 avaliações" / "1 avaliação" |
| `frontend/src/pages/workspace/SecaoAvaliacoesProfessor.jsx:460` (Avaliações do professor) | "N avaliacaoes" | "N avaliações" |
| `frontend/src/pages/workspace/TelaAvaliacaoGestao.jsx:45` | **"1 questõe"** (singular errado) / "2 questões" | "1 questão" |
| `mobile/src/screens/aluno/AvaliacoesScreen.jsx:258` | **"1 questõe"** | "1 questão" |
| `SecoesAluno.jsx:320`, `SecaoTurmasProfessor.jsx:151` | "N modulo(s)" sem acento | "módulo(s)" |

Correção: trocar a montagem por palavras inteiras (`n === 1 ? "avaliação" : "avaliações"`), sem mudar a lógica.

### 11.2 Títulos e subtítulos de seção (`data/appConfig.js`) — criticidade **Alta** (aparecem no topo das telas)

20 textos, entre eles:
- "Realizar avaliacao";
- "Avaliacoes publicadas pelos professores para os seus cursos aprovados.";
- "Catalogo de Cursos";
- "Cursos disponiveis para matricula, ainda nao cursados por voce.";
- "Inscricoes";
- "Acompanhe o andamento dos seus cursos ativos, modulo a modulo.";
- "Escolha um curso pra ver modulos, avaliacoes…".

Os dois últimos também usam o coloquial **"pra"**, e a proposta é "para", padronizado em todo o site.

### 11.3 Números revisados

| | Site | App | Servidor | Total |
|---|---|---|---|---|
| Textos com erro (1ª busca) | 329 | 12 | 380 | 721 |
| Encontrados na 2ª passada (já sem ruído óbvio) | ~232 | ~20 a 36 | — | ~250 a 270 |
| **Total revisado (aprox.)** | **~560** | **~30** | **380** | **~970** |

A 2ª passada ainda tem algum ruído: comentários com aspas, ids e caminhos de import. Por isso os números são aproximados. Na implementação, **cada troca é revisada à mão** e a busca roda de novo no fim para medir o que sobrou.

### 11.4 Ajuste no método

- A busca passa a olhar **todo literal de string** visível, menos imports, `className`, rotas, comparações e ids.
- Também passa a procurar **palavras montadas em pedaços**.
- **Validação por tela:** na Fase 1, cada tela do site e do app vai ser aberta e lida no app real (4 perfis). Assim pego o que nenhuma busca automática pega, como erro de concordância e "pra".

---

## 12. Fase 1 aplicada (29/11) — textos

**Aprovada pelo usuário ("Sim, começar") e concluída.** Sem commit.

**Acentos e grafia**
- **Site e app:** ~620 trocas, automáticas e revisadas.
  - A troca automática só mexe em texto visível.
  - Ficam de fora: comentários, nomes de variável, imports, `className`, rotas, chaves, `testID`, tipos MIME, parâmetros de URL e valores que o servidor manda (enums como `"Disponivel"`, `"Concluido"`).
  - A lista de valores protegidos foi tirada dos enums e literais do servidor.
- **Mensagens do servidor:** ~390 trocas em exceções, respostas `mensagem`, notificações e pendências. Logs, rotas, configuração e prompts de IA ficaram fora.
- **Palavras montadas em pedaços** foram reescritas como palavras inteiras: "avaliações" (3 lugares), "questão/questões" (site e app) e "inscrição(ões)".
- **Frases corrigidas à mão:** "está", "é", "só", "para" (no lugar de "pra"/"pro"), "à venda", "Voltar às avaliações", "dê o primeiro passo", "Olá", "-lo" (encerrá-lo, devolvê-lo).
- **Exceção mantida de propósito:** `"Concluido"`/`"Nao iniciado"` em `frontend/src/lib/format.js` (`normalizeProgressStatus`), porque são comparados com o valor que vem da API.
- **Fora do escopo:** títulos e descrições de cursos de teste e nomes de alunos sem acento. São **dados do banco**, não texto da interface.

**Nomenclatura (decisões do usuário, uma por vez)**
1. **Conteúdo** é o termo único para o item do módulo. "Aula" e "material" viraram "conteúdo", menos no assistente de IA quando o "material" é o arquivo enviado. "Continuar aula" no app virou "Continuar conteúdo".
2. **Inscrição em tudo**, inclusive para o aluno:
   - menu "Inscrições";
   - "Inscreva-se na CodeRyse";
   - "Solicitar inscrição";
   - "alunos inscritos";
   - mensagens do servidor.
   Ficam iguais o número do aluno (`Aluno.Matricula`), as rotas (`/app/matriculas`, `cursos-matriculados`) e o nome das classes/endpoints.
3. **"Dashboard" mantido.**
4. **"Iniciar avaliação"** em todos os botões e **"Tentar novamente"** no lugar de "Tentar de novo". O título da tela do aluno virou "Avaliações".
5. **Maiúscula só na 1ª letra:** "Meus cursos", "Catálogo de cursos", "Meus certificados", "Meu perfil", "Dados pessoais e senha", "Dados gerais", "Certificado de conclusão", "Baixar / imprimir", "Cursos e desempenho", "Adicionar quiz". Ficam como estão nomes de trilhas e exemplos, a assinatura "Coordenação Acadêmica" e nomes de abas citados em frases.

**Validação**
- Testes: servidor 615, site 459, app 254, todos passando. Testes que conferiam o texto antigo foram atualizados, inclusive os "não deve aparecer", que senão passariam sem testar nada.
- Lint dos arquivos alterados:
  - corrigido 1 erro causado pela troca (`indice` → `índice` dentro de `() => …`, já desfeito);
  - os 7 avisos de acessibilidade do `LoginScreen` do app já existiam antes.
- Varredura no app real (127.0.0.1:5173):
  - verificador de texto visível em 30+ telas dos 4 perfis e nas telas públicas;
  - sobraram só dados do banco.
- Restante na busca automática: 0 textos de interface. Ficam só a exceção acima e falsos positivos de código.

**Próximo passo:** Fase 2 (variantes globais de botão), com imagem para escolha antes de aplicar.

## 13. Fase 2 aplicada (29/11) — variantes de botão

- **Opção B aprovada** (imagem `botoes-fase2-opcoes.png`, com o CSS real do app nos temas escuro e claro): mais contraste, no mesmo estilo de hoje.
- **O que mudou:** só três variantes globais, sem mexer em nenhuma tela.
  - Arquivos: `styles/componentes.css` (tema escuro) e `styles/base.css` (tema claro).
  - **Secundário:** fundo roxo de 26%, borda roxa de 75%.
  - **Fantasma:** fundo branco de 9%, borda de 30%, texto quase branco.
  - **Perigo:** fundo vermelho de 24%, borda de 75%.
  - No tema claro: secundário com texto roxo escuro e borda de 60%; fantasma com borda de 32%; perigo com borda de 60%.
- **Não mudaram:** primário, sucesso, botões com classe própria ("Adicionar quiz", "Gerar quiz com IA", hero da página pública, painel de ações do conteúdo), o app do celular, eventos e handlers.
- **Conferido** no app real: tela do curso do Admin nos dois temas; testes do site passam.
- **Atenção:** os 28 "Cancelar" que hoje usam perigo ficaram mais vermelhos. A Fase 3 troca esses para fantasma.

## 14. Fase 3 aplicada (01/12) — modais

- **Imagem aprovada:** `modais-fase3-antes-depois-2026-12-01.png` (CSS real, temas escuro e claro).
- **Regra:**
  - Cancelar, Fechar, Voltar e Não = `fantasma`, sem o ícone de X;
  - confirmar ou salvar = `primario`;
  - destrutivo = `perigo` com ícone (lixeira, usuário riscado, arquivo);
  - `sucesso` só para resultado positivo (Reativar, Concluir compra).
- **O que mudou no site:**
  - **C1:** 9 modais de exclusão, desvínculo e inativação ficaram vermelhos com ícone. No lote da tela do módulo, a cor depende da ação (`VARIANTE_LOTE_POR_ACAO` em `lib/trilhaConteudos.js`).
  - **C2:** "Sim, desistir" ficou vermelho.
  - **C4:** o Cancelar do lote de alunos ficou neutro.
  - **B1:** 31 Cancelar/Fechar/Voltar/Não ficaram neutros.
  - **B2:** Concluir curso, Iniciar avaliação e Continuar quiz ficaram roxos.
  - **B4:** "Tirar do catálogo" e "Tirar da venda" ficaram vermelhos.
  - **B6:** "Voltar às avaliações" ficou primário.
  - **B7:** o modal de sair da conta passou a usar `<Botao>`.
- **O que mudou no app:** no **C3**, `ModalConfirmarSaida` tem Cancelar `fantasma` e Sair `perigo`. No quiz, "Continuar avaliação" fica `primario`. Só chega ao celular com um build EAS.
- **Proteção:** o teste `src/test/rodapesModais.test.js` falha se um Cancelar/Fechar/Não voltar a ser vermelho ou se uma confirmação de exclusão voltar a ser verde.
- **Não mudaram:** eventos, handlers, `disabled` e textos.
