import { useCallback, useEffect, useState } from "react";
import { EVENTO_NOTIFICACOES_NOVAS } from "./useStatusCertificados.js";
import { ApiError, apiRequest } from "../lib/api.js";

/* Avaliacoes do coordenador para o professor (GET /Cursos/{id}/feedbacks),
   da mais nova para a mais antiga. Fica no pai (tela do curso) para ele so
   mostrar o botao "Avaliacoes" quando houver registro. `chaveRecarga` muda
   quando o curso e encerrado/devolvido; tambem recarrega quando chega
   notificacao (o professor recebe o aviso pelo sino). 403/erro: lista vazia,
   o recurso e informativo. */
export default function useFeedbacksCurso({ chaveRecarga = "", cursoId, onSessionExpired }) {
  const [feedbacks, setFeedbacks] = useState([]);

  const recarregar = useCallback(() => {
    if (!cursoId) {
      return () => {};
    }

    let ativo = true;
    apiRequest(`/Cursos/${cursoId}/feedbacks`)
      .then((dados) => {
        if (ativo) {
          setFeedbacks(Array.isArray(dados) ? dados : []);
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
        }
      });

    return () => {
      ativo = false;
    };
  }, [cursoId, onSessionExpired]);

  useEffect(() => recarregar(), [recarregar, chaveRecarga]);

  useEffect(() => {
    function aoChegarNotificacao() {
      recarregar();
    }
    window.addEventListener(EVENTO_NOTIFICACOES_NOVAS, aoChegarNotificacao);
    return () => window.removeEventListener(EVENTO_NOTIFICACOES_NOVAS, aoChegarNotificacao);
  }, [recarregar]);

  return { feedbacks, recarregar };
}
