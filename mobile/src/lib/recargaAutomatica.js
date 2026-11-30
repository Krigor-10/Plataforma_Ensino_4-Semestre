import { useEffect, useRef } from "react";
import { AppState } from "react-native";

/* Recarga automatica dos dados do aluno no app (pendencia 16 de 30/11, mesma
   decisao do site - frontend/src/hooks/useRecargaAutomatica.js): o aluno nao
   via o que o professor publicou/editou ate fechar e abrir o app. Agora busca
   de novo, sem tela de carregamento:
   - quando o app volta para a frente (AppState "active");
   - a cada 1 minuto enquanto o app esta aberto na frente.
   Nao recarrega enquanto alguma janela (Modal) esta aberta - quiz, compra,
   leitura de conteudo, assistente... -, porque cada uma chama
   usePausaRecarga(visivel). */
export const INTERVALO_RECARGA_MS = 60_000;
// Evita duas recargas seguidas (ex.: voltar para o app logo depois do minuto).
export const MINIMO_ENTRE_RECARGAS_MS = 15_000;

let pausas = 0;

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

export function podeRecarregarAgora(estadoApp = AppState.currentState) {
  return pausas === 0 && estadoApp !== "background" && estadoApp !== "inactive";
}

// Janelas do app chamam com o proprio `visivel`: enquanto aberta, nada de
// recarregar os dados por baixo dela.
export function usePausaRecarga(ativa) {
  useEffect(() => {
    if (!ativa) {
      return undefined;
    }
    return pausarRecargaAutomatica();
  }, [ativa]);
}

export function useRecargaAutomatica({ ativo, onRecarregar, intervaloMs = INTERVALO_RECARGA_MS }) {
  const onRecarregarRef = useRef(onRecarregar);
  // Marcado no efeito abaixo (Date.now nao pode rodar durante o render).
  const ultimaRecargaRef = useRef(0);

  useEffect(() => {
    onRecarregarRef.current = onRecarregar;
  }, [onRecarregar]);

  useEffect(() => {
    if (!ativo) {
      return undefined;
    }

    ultimaRecargaRef.current = Date.now();

    function tentarRecarregar(estadoApp) {
      if (Date.now() - ultimaRecargaRef.current < MINIMO_ENTRE_RECARGAS_MS || !podeRecarregarAgora(estadoApp)) {
        return;
      }
      ultimaRecargaRef.current = Date.now();
      onRecarregarRef.current();
    }

    const intervalo = setInterval(() => tentarRecarregar(AppState.currentState), intervaloMs);
    const assinatura = AppState.addEventListener("change", (estado) => {
      if (estado === "active") {
        tentarRecarregar(estado);
      }
    });

    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [ativo, intervaloMs]);
}
