import { useEffect, useMemo, useState } from "react";
import { ApiError, apiRequest } from "../lib/api.js";

/* Status do certificado do aluno (GET /Certificados/status) num lugar so -
   item 3 da auditoria de 28/11 (docs/auditorias/AUDITORIA-MELHORIAS-WEB-
   2026-11-28.md). A regra continua 100% no servidor (CertificadoService);
   aqui so carrega e indexa por matricula e por curso. Recarrega sozinho
   quando a barra do topo percebe notificacao nova (ex.: "Certificado
   emitido"), pra faixa e o selo mudarem sem o aluno recarregar a tela. */

export const EVENTO_NOTIFICACOES_NOVAS = "coderyse:notificacoes-novas";

export function avisarNotificacoesNovas() {
  window.dispatchEvent(new CustomEvent(EVENTO_NOTIFICACOES_NOVAS));
}

export function useStatusCertificados(onSessionExpired) {
  const [lista, setLista] = useState([]);

  useEffect(() => {
    let ignorar = false;

    async function carregar() {
      try {
        const resposta = await apiRequest("/Certificados/status");
        if (!ignorar) {
          setLista(Array.isArray(resposta) ? resposta : []);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
        }
        // Falha ao carregar nao quebra a tela - sem status, a faixa some
        // (mais seguro que mostrar "liberado" por padrao).
      }
    }

    carregar();
    window.addEventListener(EVENTO_NOTIFICACOES_NOVAS, carregar);

    return () => {
      ignorar = true;
      window.removeEventListener(EVENTO_NOTIFICACOES_NOVAS, carregar);
    };
  }, [onSessionExpired]);

  return useMemo(
    () => ({
      porMatriculaId: new Map(lista.map((item) => [Number(item.matriculaId), item])),
      porCursoId: new Map(lista.map((item) => [Number(item.cursoId), item]))
    }),
    [lista]
  );
}
