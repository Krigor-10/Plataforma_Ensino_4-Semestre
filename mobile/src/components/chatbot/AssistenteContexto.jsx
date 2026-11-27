import { createContext, useContext } from "react";

/* Quem esta dentro do AlunoWorkspace (atalhos "Por quê?", notificacoes) abre
   o Assistente CodeRyse por aqui, sem receber callback por prop. Fora do
   provider (testes de tela isolada) devolve null e os atalhos nao aparecem. */
const AssistenteContexto = createContext(null);

export const AssistenteProvider = AssistenteContexto.Provider;

export function useAssistente() {
  return useContext(AssistenteContexto);
}
