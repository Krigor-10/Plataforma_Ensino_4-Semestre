# Análise de viabilidade — formas de pagamento/parcelamento e termos de uso/LGPD (02/12/2026)

Itens 3 e 4 de `docs/pendencias/PENDENTES-2026-12-02.md`. Só análise: nada foi alterado no projeto.

---

## 3. Formas de pagamento e parcelamento

### Como funciona hoje (lido no código)

- **Compra pelo aluno logado** (Catálogo, Home ou `/cursos` → "Comprar" → `ConfirmacaoCompraModal` no site, `ConfirmacaoCompraSheet` no app).
  - Um clique em "Confirmar compra" chama `POST /Matriculas/comprar`.
  - O servidor cria a matrícula e o `Pagamento` e já o marca como **Pago** na mesma hora (`MatriculaService.ComprarCursoAsync` → `ConfirmarPagamento()`).
- **Cadastro do visitante com um curso pago escolhido:** a matrícula nasce com o pagamento **Pendente**. O aluno conclui depois em "Meus cursos › Concluir compra" (`POST /Pagamentos/{id}/confirmar`). Se não concluir em **3 dias**, o pagamento vence sozinho (`PagamentoVencimentoService`, `DiasParaVencerPadrao = 3`).
- **`Pagamento` guarda só:** `Valor`, `Status` (Pendente/Pago/Cancelado), `CriadoEm` e `PagoEm`. Não guarda forma de pagamento nem parcelas.
- **Onde o preço aparece hoje:**
  - site: `CartaoCursoPublico`, `ModalCursoPublico`, catálogo do aluno (`SecaoMatriculas`) e `ConfirmacaoCompraModal`;
  - app: `CatalogoScreen` e `ConfirmacaoCompraSheet`.
  - Nenhum desses lugares mostra parcelas nem forma de pagamento.
- **Já decidido:** o pagamento é simulado e assim fica (decisão do SEG-04). Nada aqui vira cobrança real.

### Proposta em dois níveis

**Nível A — só mostrar parcelamento (sem mudar o servidor).**
- Cartão do curso, janela de detalhes e confirmação mostram "R$ 59,90 · ou 6x de R$ 9,98 sem juros".
- A conta é feita na tela, com uma regra fixa (ex.: até 12x, parcela mínima de R$ 10,00, sem juros), num arquivo só (`shared/`), usado pelo site e pelo app.
- **Esforço:** pequeno, cerca de meio dia, mais o build EAS para o app.
- **Risco:** baixo. É só informação.

**Nível B — o aluno escolhe a forma (Pix, cartão ou boleto), ainda simulado.**
- Na confirmação da compra, três opções:
  - **Pix:** libera na hora (como hoje), com tela de "Pix aprovado".
  - **Cartão de crédito:** escolhe o número de parcelas e libera na hora. **Não pede número de cartão:** é simulado, e o sistema não deve coletar dados de cartão.
  - **Boleto:** a matrícula fica com pagamento **Pendente**, o aluno vê "boleto gerado, vence em 3 dias" e um botão "Simular pagamento do boleto". Reaproveita o "Concluir compra" e o vencimento automático de 3 dias que já existem.
- O servidor passa a guardar a forma e as parcelas:
  - `Pagamento.FormaPagamento` (enum) e `Pagamento.Parcelas`;
  - `ComprarCursoDto` com os mesmos campos;
  - migration e script idempotente para o Azure, aplicado antes do push.
- A tela Inscrições (aba Vendas) pode mostrar a forma e as parcelas de cada venda.
- **Esforço:** médio, cerca de 1 a 1,5 dia. Servidor, site, app, testes e build EAS.
- **Risco:** médio-baixo. A regra do boleto pendente já existe; a mudança é escolher quando o pagamento nasce Pago ou Pendente.

**Cuidado em qualquer nível:** deixar claro na confirmação que é um **ambiente de demonstração: nenhum valor é cobrado**. Sem isso, as opções Pix, cartão e boleto podem parecer cobrança real.

### Decisões necessárias (uma por vez)
1. **Nível:** só mostrar parcelas (A) ou também escolher a forma (B)?
2. **Regra das parcelas:** fixa no código ou configurada pelo Admin? `ConfiguracaoComercial` já existe e guarda o preço da tentativa extra.
3. **Valores da regra:** máximo de parcelas, valor mínimo da parcela, com ou sem juros.
4. **Boleto (se B):** fica pendente e vence em 3 dias, como hoje?
5. **Tentativa extra paga:** usa a mesma escolha de forma de pagamento?

---

## 4. Termos de uso e LGPD

### Como funciona hoje (lido no código)

- **Cadastro do aluno** (`CadastroScreen` → `POST /Alunos/cadastro-completo`, `CadastroAlunoDto`). Coleta:
  - **nome, e-mail, CPF, telefone, endereço completo** (CEP, rua, número, bairro, cidade e estado);
  - senha e curso.
- **Não há:** nenhum texto, link ou caixa de aceite de termos de uso ou política de privacidade, nem páginas `/termos` ou `/privacidade`. Não aparece "LGPD", "privacidade" ou "consentimento" no site nem no app.
- O cadastro é **só pelo site**. O app do celular só tem login.
- **Outros dados pessoais tratados pelo sistema** (precisam constar na política):
  - progresso, notas, tentativas e certificados;
  - conversas com o assistente. Ficam guardadas e são apagadas por uma rotina automática (`ChatbotExpurgoService`);
  - conteúdo enviado à IA: o Google Gemini gera questões a partir do material; o Anthropic Claude responde o chatbot usando dados do próprio aluno;
  - hospedagem e arquivos na Microsoft Azure, e-mails (MailKit), monitoramento de erros do app (Sentry).
- **Direitos do titular (LGPD, art. 18):** acessar, corrigir e excluir os dados. Hoje o aluno não tem "baixar meus dados" nem "excluir minha conta". A inativação é feita pelo Admin.
- **Minimização:** o endereço completo é obrigatório no cadastro, mas não aparece em nenhuma funcionalidade (não há nota fiscal nem entrega). Vale decidir se continua obrigatório.

### Proposta

1. **Páginas públicas `/termos` e `/privacidade`**, com link no rodapé público, no cadastro, no login e em Meus dados.
   - O texto fica no próprio site, com **versão e data** no topo.
   - Eu posso escrever um **rascunho-modelo** para o projeto acadêmico. Não substitui revisão jurídica.
2. **Caixa obrigatória no cadastro:** "Li e aceito os Termos de Uso e a Política de Privacidade", com os links.
   - O servidor recusa o cadastro sem o aceite e grava `TermosVersaoAceita` e `TermosAceitosEm` no `Usuario`.
   - Migration e script do Azure.
3. **Aceite no primeiro acesso (e quando a versão mudar):** ao entrar, se a versão aceita for diferente da atual, abre uma janela obrigatória "Atualizamos nossos termos", com Aceitar e Sair (`POST /Auth/aceitar-termos`).
   - Isso cobre **todos os alunos que já existem**, os outros perfis (se decidido) e o **app do celular**. No app, chega com o build EAS.
4. **Opcional, depois:** "Baixar meus dados" e "Solicitar exclusão da conta" em Meus dados. Uma alternativa simples é usar os chamados com assunto "Conta e acesso".

**Esforço:**
- itens 1 a 3: cerca de 1 a 1,5 dia, mais escrever o texto, rodar os testes e fazer o build EAS;
- item 4: mais cerca de 1 dia.

**Risco:** baixo. A janela de aceite precisa de cuidado para não travar o login, por exemplo se o servidor falhar ao gravar o aceite.

### Decisões necessárias (uma por vez)
1. **Onde pedir o aceite:** só no cadastro, só no primeiro acesso, ou nos dois (recomendado)?
2. **Quem precisa aceitar:** só alunos ou todos os perfis (professor, coordenador, Admin)?
3. **Texto:** eu escrevo o rascunho-modelo para você revisar?
4. **Guardar o IP do aceite** junto com a data e a versão?
5. **"Baixar meus dados" e "excluir conta":** agora ou depois?
6. **Endereço no cadastro:** continua obrigatório ou passa a ser opcional (minimização de dados)?

---

## Decisões do usuário (02/12/2026)

### Pagamento
1. **Nível B:** o aluno escolhe a forma de pagamento (Pix, cartão ou boleto), simulada, com o aviso "ambiente de demonstração, nenhum valor é cobrado".
2. **Regra das parcelas configurada pelo Admin**, na mesma tela do preço da tentativa extra (`ConfiguracaoComercial`): máximo de parcelas e valor mínimo da parcela.
3. **Valores iniciais:** até 12x, parcela mínima de R$ 10,00, sem juros. Ex.: R$ 59,90 vai até 5x de R$ 11,98; R$ 29,90 vai até 2x.
4. **Boleto:** fica pendente e vence em 3 dias (regra que já existe). O curso só libera com "Simular pagamento do boleto" em Meus cursos.
5. **Tentativa extra:** só Pix ou cartão à vista (sem boleto e sem parcelas).

### Termos de uso e LGPD
1. **Aceite no cadastro** (caixa obrigatória) **e no primeiro acesso** (janela obrigatória quando a versão aceita é diferente da atual; cobre quem já tem conta e o app).
2. **Todos os perfis** aceitam ao entrar (aluno, professor, coordenador e Admin).
3. **Texto:** eu escrevo um rascunho-modelo com os dados e serviços reais; o usuário revisa antes de aplicar.
4. **Sem IP:** guarda só data, hora e versão aceita.
5. **Direitos do titular:** por enquanto, a Política explica que o pedido de acesso, correção ou exclusão é feito por chamado (assunto "Conta e acesso") e o Admin atende. Os botões "Baixar meus dados" e "Excluir minha conta" ficam para depois.
6. **Endereço continua obrigatório** no cadastro. A Política explica para que é coletado.
