# Pendências para 02/12/2026

Registradas em 01/12 a pedido do usuário. Corrigir amanhã.

## 0. URGENTE — Limpar e organizar os arquivos (Visual Studio) e o GitHub

> **Feito 02/12 (noite):** documentos do PIM em `PIM 4°SEM/Documentação`; `.claude/` e `*_backup_*.asta` no `.gitignore`; docs reorganizada em `historico/`, `referencias/` e `arquitetura/` (índice em `docs/README.md`, caminhos citados no código atualizados; `docs/chatbot` ficou no topo porque a API lê a base de conhecimento); script do banco de 25/11 no lugar do de 22/09; branch `diagramas-uml` apagada.

Pedido do usuário em 01/12 à noite, marcado como **urgente**. Antes de apagar ou mover qualquer coisa, mostrar a lista ao usuário e pedir o OK; nada some sem confirmação.

**O que já se vê na pasta do projeto** (levantamento de 01/12, só leitura):
- **Raiz cheia de coisas que não são do projeto .NET:**
  - `seed-startup.stdout.log`, `seed-startup.stderr.log`, `logs/`, `node_modules/` (na raiz), `bin/`, `obj/`, `.vs/` e o `.csproj.user`. Estão no `.gitignore`, então não vão para o GitHub, mas poluem o Gerenciador de Soluções do Visual Studio;
  - `DIAGRAMA-BANCO-APRESENTACAO.md` solto na raiz.
- **`.claude/` não está no `.gitignore`.** Verificar o que há lá (ex.: `worktrees` de agentes) e ignorar.
- **`PIM 4°SEM/`:**
  - 37 arquivos já versionados;
  - 15 backups `.asta` sem versionar (`CodeRyse-Diagramas-Sequencia_backup_2026-10-26b…27i`);
  - `ScriptBancoSQLCodeRyse/` sem versionar.
  - Decidir o que entra no git, o que vai para uma pasta de arquivo e o que pode ser apagado.
- **`docs/`:** cerca de 35 pastas (48 MB, 320 arquivos versionados) misturando prompts já aplicados, imagens de proposta, auditorias e pendências.
  - Proposta: separar em `docs/arquitetura`, `docs/producao`, `docs/apresentacao` e `docs/historico` (prompts e propostas já aplicados);
  - `docs/progresso-2026-04-28.md` e `docs/CodeRyse-Sequencia-Login.asta` estão soltos na raiz de `docs`.
- **Arquivos soltos sem commit:**
  - `docs/apresentacao/GUIA-ESTUDO-BACKEND-STACK-CodeRyse.pdf`;
  - 2 prompts (`docs/fluxo-venda-cursos/PROMPT-agente-gratuito-e-pago-ja-completos.md` e `docs/redesign-mobile/PROMPT-agente-botao-seta-relevo.md`);
  - este arquivo de pendências e os 2 prints.
- **`wwwroot/`** tem 16 arquivos do build do React versionados. O deploy e o Dockerfile já geram de novo; avaliar se continua no git (o README diz que serve para rodar só o backend sem Node).
- **`mobile/app.config.js` e `mobile/eas.json`:** alterados só localmente (versionCode 10, perfis). Decidir como guardar sem commitar segredo ou versão local.

**GitHub:**
- branch remota antiga `diagramas-uml`: ver se já foi mesclada e apagar;
- conferir o README (estrutura de pastas, como rodar) depois da limpeza;
- conferir os arquivos grandes no histórico (imagens e vídeos em `docs`).

**Como fazer (sugestão):**
1. levantar a lista completa do que apagar, mover ou ignorar e mostrar ao usuário;
2. aplicar em um commit só de organização (sem mudar código);
3. rodar os testes e o build para garantir que nada quebrou (caminhos usados no código, `Dockerfile`, CI).

## 1. PDF no modal do conteúdo: Ctrl + rodinha dá zoom na tela inteira — FEITO 02/12

> **Feito:** `VisualizadorPdfConteudo.jsx` trata o Ctrl + rodinha só no PDF, ligado ao mesmo zoom das lupas (60% a 220%), com dica "Ctrl + rodinha para zoom" e o % atual. Teste `VisualizadorPdfConteudo.test.jsx`. Conferido no app (Admin › Redes › Módulo 02 › PDF): 100% → 120%, página sem zoom.


- **Onde:** janela do conteúdo PDF quando o aluno está fazendo o conteúdo (ex.: "1 - Material Didático", PDF · Módulo 02, "Página 1 de 44", "Item 1 de 3").
- **Print:** `2026-12-01-pdf-modal-ctrl-rodinha.png`.
- **Hoje:** Ctrl + rolagem do mouse aplica o zoom do navegador na página toda, dentro e fora do modal.
- **Esperado:** igual à prévia de **imagem**: o zoom vale só para o PDF dentro do modal. A página não muda.
- **Pista técnica:**
  - O PDF é desenhado por `components/VisualizadorPdfConteudo.jsx`, que já tem botões de zoom (lupas − e +).
  - A imagem foi resolvida em 30/11 (`components/ImagemComZoom.jsx`, pendência 15): o evento `wheel` é registrado com `addEventListener(..., { passive: false })` e o `preventDefault()` é chamado só com Ctrl.
  - Aplicar o mesmo no visualizador de PDF, ligando Ctrl + rodinha ao zoom que as lupas já usam.
  - Conferir no aluno e na prévia do professor (`JanelaPreviaItem`), que usam o mesmo visualizador.

## 2. Tela Cursos do Admin sem botão "Voltar" para a grade de cursos — FEITO 02/12

> **Feito (escolha do usuário: "sempre na grade"):** "← Voltar · Cursos" no topo da grade de Cursos (Admin e Coordenador, mesma tela). Volta para a tela de onde a pessoa veio no painel (`rotaAnterior()` em `lib/router.js`); se veio de um curso ou não há tela anterior, vai para o Panorama. Teste `lib/rotaAnterior.test.js`. Conferido: Chamados › Cursos › Voltar → Chamados.


- **Onde:** Admin › Acadêmico › Cursos.
- **Print:** `2026-12-01-cursos-admin-sem-voltar.png`. Aba "Em andamento" (0) com "Nenhum curso encontrado"; abas Encerrados (1), À venda (4) e Fora da venda (0); filtros Coordenador e Modelo.
- **Pedido do usuário:** não há botão de voltar que leve o usuário de volta à grade de cursos.
- **Antes de corrigir:** confirmar com o usuário de qual tela ele vem quando sente falta do "Voltar". Pode ser a tela de um curso aberto a partir do Panorama ("Abrir curso", atalhos do bloco "Precisa da sua atenção") ou a própria grade com filtro ou aba vazia. Seguir o padrão do `BotaoVoltar` das outras telas (Voltar na mesma linha da trilha "Cursos › …").

---

# Para analisar viabilidade (registrado em 01/12)

Pedido do usuário: só registrar e analisar a viabilidade antes de decidir. Não implementar sem aprovação.

## 3. Formas de pagamento e parcelamento

- **Hoje:** o pagamento é simulado. Nenhum curso, nem na vitrine da Home nem no catálogo (`/cursos` e catálogo do aluno), mostra parcelamento ("12x de R$ ..."). Também não há escolha da forma de pagamento (Pix, cartão, boleto).
- **Contexto já decidido:** o pagamento simulado é definitivo (decisão do SEG-04, `docs/bugs`). Qualquer forma de pagamento continua simulada; a ideia é dar a escolha e a informação ao aluno, sem gateway real.
- **Analisar:**
  - onde mostrar o parcelamento: cartão do curso, janela de detalhes e confirmação da compra;
  - regra das parcelas: número máximo, valor mínimo da parcela, com ou sem juros;
  - escolha da forma na confirmação da compra (`ConfirmacaoCompraModal`), no site e no app;
  - o que cada forma muda no fluxo simulado: Pix e cartão liberam na hora? Boleto fica pendente até "pagar" e vence em 3 dias, como o pagamento pendente de hoje?
  - se é preciso guardar a forma e o número de parcelas no `Pagamento` (migration e script do Azure) e mostrar isso na aba Vendas de Inscrições.

## 4. Termos de uso e LGPD no cadastro / primeiro acesso do aluno — FEITO 02/12 (sem commit)

> **Feito:** texto aprovado (`docs/termos/RASCUNHO-termos-e-privacidade-v1.md`, imagens `docs/termos/proposta-*.png`).
> - Páginas públicas `/termos` e `/privacidade` (`PaginaLegal.jsx`, texto em `shared/termos.js`) e coluna "Legal" no rodapé público.
> - Caixa obrigatória no fim do cadastro (`CaixaAceiteTermos.jsx`); o servidor recusa sem `aceitouTermos` e grava versão e data.
> - Janela obrigatória no primeiro acesso, todos os perfis (`JanelaAceiteTermos.jsx`, `POST /Auth/aceitar-termos`); no app, tela `AceiteTermosScreen.jsx` antes do Início (precisa de build EAS).
> - `Usuario.TermosVersaoAceita` e `TermosAceitosEm` (migration `AdicionarAceiteTermosEmUsuario`); versão vigente em `Common/TermosVigentes.cs` = `VERSAO_TERMOS` de `shared/termos.js`.
> - **Antes do push:** aplicar `docs/producao/SCRIPT-azure-aceite-termos-2026-12-02.sql` no Azure e trocar `VIGENTE_DESDE` em `shared/termos.js` pela data real da publicação.
> - Conferido no app local: cadastro sem a caixa mostra o erro; com a caixa entra direto; professor e aluno antigos veem a janela; aceitar grava no servidor; "Sair" desconecta.


- **Hoje:** o aluno se cadastra sem ver termos de uso nem aviso de privacidade (LGPD).
- **Ideia do usuário:** mostrar no primeiro acesso.
- **Analisar:**
  - onde pedir o aceite:
    - caixa "Li e aceito os Termos de Uso e a Política de Privacidade" no cadastro;
    - janela obrigatória no primeiro login;
    - ou as duas;
  - texto dos termos e da política (quem escreve, versão, data). As páginas `/termos` e `/privacidade` seriam públicas, com link no rodapé;
  - guardar o aceite no servidor: data, versão e, se possível, IP (migration e script do Azure). Exigir de novo quando a versão mudar;
  - alunos que já existem: pedir o aceite no próximo login;
  - app do celular: a mesma tela no primeiro acesso (precisa de build EAS);
  - outros perfis (professor, coordenador, Admin): exigir também?

## 5. Alterações só aparecem depois de recarregar a página (F5)

- **Relato do usuário (01/12):** toda vez que faz uma alteração, como incluir um novo curso, precisa recarregar a página para a mudança aparecer.
- **Contexto:**
  - Em 30/11 (pendência 16) foi resolvido o caso de **outra pessoa** mudar algo: o painel recarrega ao voltar para a aba e a cada 1 minuto (`hooks/useRecargaAutomatica.js` + `WorkspaceScreen.jsx`).
  - Este caso é outro: a **própria pessoa** faz a ação e a tela não atualiza na hora. Pode levar até 1 minuto, ou só aparecer com F5.
- **Verificar:**
  - reproduzir pelo menos com "Novo curso" (Admin): depois de salvar, o curso deveria aparecer na grade na hora;
  - conferir se as ações chamam `onRefresh` (o `setRefreshKey` do `WorkspaceScreen`) ou atualizam a lista local depois do sucesso;
  - listar as outras ações com o mesmo problema: editar curso, publicar ou despublicar, criar módulo, conteúdo ou avaliação, inativar aluno, destacar na Home, etc.;
  - a recarga automática pausa com janela aberta ou campo em foco; ver se ela fica parada depois de fechar a janela de criação;
  - testar também no app do celular.
