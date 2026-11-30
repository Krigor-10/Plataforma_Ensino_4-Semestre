import { useEffect, useRef } from "react";

/* Recarga automatica dos dados do painel (pendencia 16 de 30/11, decisao do
   usuario): o aluno nao via o que o professor publicou/editou ate apertar F5,
   porque o painel so busca os dados ao abrir. Agora busca de novo, sem tela
   de carregamento:
   - quando a pessoa volta para a aba/janela do site;
   - a cada 1 minuto enquanto a aba esta visivel.
   Nao recarrega no meio de uma acao: com janela (modal) aberta, com um campo
   de formulario em foco ou enquanto alguma tela pediu pausa (ex.: aluno
   respondendo um quiz, ver pausarRecargaAutomatica). */
export const INTERVALO_RECARGA_MS = 60_000;
// Evita duas recargas seguidas (ex.: voltar para a aba logo depois do minuto).
export const MINIMO_ENTRE_RECARGAS_MS = 15_000;

let pausas = 0;

// Telas que nao podem ser atualizadas no meio do uso chamam isto e devolvem
// a funcao retornada quando terminam (ex.: no cleanup de um useEffect).
export function pausarRecargaAutomatica() {
  pausas += 1;
  let liberada = false;
  return () => {
    if (!liberada) {
      liberada = true;
      pausas -= 1;
    }
  };
}

export function podeRecarregarAgora(doc = document) {
  if (pausas > 0) {
    return false;
  }
  if (doc.visibilityState === "hidden") {
    return false;
  }
  if (doc.querySelector('[role="dialog"], [aria-modal="true"]')) {
    return false;
  }
  const ativo = doc.activeElement;
  if (ativo && (ativo.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(ativo.tagName))) {
    return false;
  }
  return true;
}

export function useRecargaAutomatica({ ativo, onRecarregar, intervaloMs = INTERVALO_RECARGA_MS }) {
  const onRecarregarRef = useRef(onRecarregar);
  const ultimaRecargaRef = useRef(Date.now());

  useEffect(() => {
    onRecarregarRef.current = onRecarregar;
  }, [onRecarregar]);

  useEffect(() => {
    if (!ativo) {
      return undefined;
    }

    ultimaRecargaRef.current = Date.now();

    function tentarRecarregar() {
      if (Date.now() - ultimaRecargaRef.current < MINIMO_ENTRE_RECARGAS_MS || !podeRecarregarAgora()) {
        return;
      }
      ultimaRecargaRef.current = Date.now();
      onRecarregarRef.current();
    }

    function aoMudarVisibilidade() {
      if (document.visibilityState === "visible") {
        tentarRecarregar();
      }
    }

    const intervalo = window.setInterval(tentarRecarregar, intervaloMs);
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    window.addEventListener("focus", tentarRecarregar);

    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      window.removeEventListener("focus", tentarRecarregar);
    };
  }, [ativo, intervaloMs]);
}
