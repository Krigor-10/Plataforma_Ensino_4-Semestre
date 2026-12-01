# Proposta: tentativa extra paga quando o aluno reprova na avaliação

30/11/2026. Ideia do usuário: cobrar para refazer a avaliação quando o aluno reprova. **Proposta, ainda não aplicada.** As decisões em aberto estão no fim.

Imagens (tiradas do app real, aluno de teste, curso Desenvolvimento Web Full Stack):
- `hoje-tentativas-esgotadas.jpg`: hoje.
- `proposta-comprar-nova-tentativa.png`: proposta (montada na tela de verdade, só visual).

## Como funciona hoje (conferido no código)

- **Tentativas:** cada avaliação tem um número de tentativas definido pelo professor (`Avaliacao.TentativasPermitidas`). Quiz: de 1 a 10. Prova/Exercício: sem limite máximo.
- **Esgotou:** o servidor recusa com "O limite de tentativas para esta avaliação já foi atingido." (`AvaliacaoService`, ~linha 766). Não existe forma de liberar outra tentativa, nem pelo professor ou coordenador.
- **Nota:** vale a **melhor** tentativa corrigida (`ProgressoAlunoService`, decisão F1 de 26/11).
- **Média do curso:** média simples das **Provas/Exercícios**. Quiz fica fora (é formativo).
- **Aprovação / certificado:** com avaliação formal publicada, o certificado exige **nota final ≥ 7,0** (`CertificadoService`, ~linha 350). O certificado é emitido automaticamente quando os requisitos são cumpridos.
- **Pagamento:** simulado (decisão SEG-04), com o mesmo fluxo de compra de curso (`Pagamentos`, Pendente → Pago).

**Problema na tela de hoje:** quando o aluno esgota as tentativas com nota baixa (ex.: 0,0), a avaliação aparece como **"Concluída" em verde**, e o aluno não tem saída. Um dos chamados do aluno de teste é justamente "não consigo refazer a avaliação".

## Proposta

1. **Quando aparece:** Prova/Exercício (as que contam para a média) em que o aluno **usou todas as tentativas** e a **melhor nota ficou abaixo de 7,0**.
2. **O que muda na tela:**
   - o selo passa de "Concluída" (verde) para **"Reprovada"** (vermelho);
   - aparece um aviso com o botão **"Comprar nova tentativa · R$ 9,90"**, a dica de revisar os módulos em que mais errou e o contador "Tentativas extras: 0 de 2".
3. **Compra:** mesmo fluxo da compra de curso (janela de confirmação, pagamento simulado). Paga → libera **uma** tentativa a mais naquela avaliação para aquele aluno.
4. **Nota:** continua valendo a **maior** nota. Se passar de 7,0 e cumprir o resto, o certificado sai automaticamente, como hoje.
5. **Limite:** até **2 tentativas extras** por avaliação, para não virar "pagou, passou".
6. **Transparência (Código de Defesa do Consumidor):** a página do curso informa, antes da compra, que tentativas extras são pagas e quanto custam.
7. **Admin:** as compras de tentativa entram na receita (Inscrições › Vendas), separadas da venda de curso.

## O que precisa no sistema (resumo técnico)

- **Servidor:** registro de tentativa extra comprada por matrícula e avaliação (tabela nova, com o pagamento ligado), somado a `TentativasPermitidas` na checagem de limite; endpoint de compra; preço configurável; migration + script do Azure antes do push.
- **Site:** selo "Reprovada", aviso com o botão e a janela de compra na tela de Avaliações do aluno; texto na página do curso; receita separada em Inscrições › Vendas.
- **App do celular:** o mesmo na tela de avaliações; precisa de build EAS.
- **Assistente (chatbot):** atualizar a base de conhecimento ("como refazer a avaliação").

## Decisões do usuário (30/11)

1. **Cursos:** vale em **todos**, inclusive Gratuito (o curso é grátis, a nova chance na prova é paga).
2. **Preço:** **valor único** para a plataforma, que o **Admin define** nas configurações (começa em R$ 9,90).
3. **Limite:** até **2 tentativas extras** por avaliação, **sem espera** (pode comprar logo depois de reprovar).
4. **Acompanhado:** professor/coordenador **não** liberam tentativa de graça; só comprando, igual aos outros cursos.
5. O selo "Concluída" em verde para quem reprovou passa a ser **"Reprovada"** junto com esta mudança.

Status: decisões fechadas, **não aplicado**.
