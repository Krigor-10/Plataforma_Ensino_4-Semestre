# Aluno › Progresso › curso — proposta (28/11/2026), em decisão

Imagens nesta pasta: `progresso-aluno-proposta.png` (v1) e `progresso-aluno-proposta-v2.png` (v2, após o retorno do usuário).

Retorno do usuário à v1: o bloco de avaliações pode entrar, mas em **abas Módulos | Avaliações**; os itens do módulo estavam pesados (ícone grande, muito espaço) e os ícones num modelo diferente da tela de Cursos (lá: quadrado cheio, verde quando concluído — `painel-itens-modulo__icone--verde`).

v2 (aguardando aprovação):
- cartão do curso igual; "Itens concluídos 8/8" (conteúdos + quizzes); nota final vermelha se < 7;
- faixa "Parabéns! … certificado já foi emitido" + "Ver meu certificado" (sai o cartão verde do fim);
- abas Módulos (2) | Avaliações (7);
- linha do módulo: "3 aulas · 2 quizzes ▬ 100% ✓" (sai a faixa Progresso/Conteúdos/Status ao abrir);
- itens em uma linha: ícone 28px no modelo da tela de Cursos + título + tipo + ✓ (aula) ou "✓ Respondido" (quiz, sem nota);
- aba Avaliações: as mesmas linhas da tela Avaliações do aluno (Nota verde/vermelha, ✓ Concluída, ↻ N tentativas).

## PENDENTE para a próxima sessão (decidido em 28/11)
- Na v2 o usuário escolheu "Ajustar antes", mas ainda não disse o quê; em 28/11 pediu para deixar o ajuste desta tela para a próxima sessão.
- Ao retomar: abrir `progresso-aluno-proposta-v2.png`, perguntar o que ajustar (uma coisa por vez), refazer a imagem e só depois aplicar.
- Desde então mudou o resto do app (levar em conta na v3): ícones com cor por TIPO (opção B, quadrado cheio, check verde no canto quando concluído — docs\historico\cores-tipos-conteudo); nota "Nota X" verde ≥ 7 / vermelha < 7; "↻ N tentativas" no texto da linha; tela do módulo sem selo de tipo à direita e com as quantidades à direita do cabeçalho (ícone + separador).

## PENDENTE 2 (28/11) — KPI "Conteúdos concluídos" do cartão do curso do aluno não conta quiz
- Onde: cartão do curso do aluno (CartaoCursoModulo médio), na trilha (Aluno › Cursos › curso, `TelaCursoAluno`) e no Progresso › curso (`DetalheProgressoCurso`); os dois usam `montarKpisCursoAluno` em `frontend/src/pages/workspace/SecoesAluno.jsx`.
- Problema (print do usuário): mostra "4/4 Conteúdos concluídos", mas os módulos dizem "5 de 5" e "3 de 3" (8 itens = conteúdos + quizzes). O KPI só soma `modulo.conteudos`.
- Decidir na próxima sessão (uma pergunta): (a) o KPI passa a contar quizzes também ("Itens concluídos 8/8"), ou (b) um 4º KPI "Quizzes concluídos" com a soma dos quizzes dos módulos. Quiz conta como concluído quando enviado (`tentativasRealizadas > 0`, mesma regra da trilha).
- Ligado ao redesign desta tela (v2 tinha "Itens concluídos 8/8").

## APLICADO em 29/11 (v3, sem commit)
- Ajustes pedidos sobre a v2: ícone dos itens na **cor do tipo** com **check verde no canto** (igual à tela do módulo); **sem o ✓ à direita das aulas** (o quiz respondido mantém "✓ Respondido").
- Imagem aprovada: `progresso-aluno-proposta-v3.png`.
- Código: `DetalheProgressoCurso` em `frontend/src/pages/workspace/SecoesAluno.jsx` (abas Módulos | Avaliações, linha do módulo "N aulas · N quizzes" + barra + % + ✓, itens compactos, faixa do certificado no lugar do cartão do fim, botão "Continuar curso" enquanto < 100%); linha da avaliação extraída em `InfoLinhaAvaliacaoAluno` (reusada pela tela Avaliações); CSS `progresso-modulo-aluno__*` / `progresso-itens-aluno__*` em `workspace.css`.
- PENDENTE 2 resolvido com a opção (a): KPI **"Itens concluídos"** (conteúdos + quizzes enviados) na trilha e no Progresso; nota final verde ≥ 7 / vermelha < 7.
- App do celular não mudou.
- Ajuste depois de ver no app (29/11): aula concluída também mostra **"✓ Concluído" à direita** (como o "✓ Respondido" do quiz), para a linha não ficar vazia.
