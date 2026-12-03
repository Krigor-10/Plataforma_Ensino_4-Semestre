import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api.js";

/* GET /Cursos/desempenho (já filtrado pelo servidor para o professor, o
   coordenador ou o Admin) como Map cursoId -> { totalAlunos, alunosAtivos,
   percentualConclusao (0 a 100) }. Usado pelos Panoramas (docs/historico/dashboards,
   01/12). Erro de rede: o mapa fica vazio e a tela mostra sem esses números. */
export function useDesempenhoCursos(ativo = true) {
  const [porCursoId, setPorCursoId] = useState(() => new Map());
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    if (!ativo) return undefined;
    let efeitoAtivo = true;

    Promise.resolve()
      .then(() => apiRequest("/Cursos/desempenho"))
      .then((lista) => {
        if (!efeitoAtivo || !Array.isArray(lista)) return;
        setPorCursoId(
          new Map(
            lista.map((item) => [
              Number(item.cursoId),
              {
                totalAlunos: Number(item.totalAlunos) || 0,
                alunosAtivos: Number(item.alunosAtivos) || 0,
                percentualConclusao: Number(item.percentualConclusao) || 0
              }
            ])
          )
        );
      })
      .catch(() => {})
      .finally(() => {
        if (efeitoAtivo) setCarregado(true);
      });

    return () => {
      efeitoAtivo = false;
    };
  }, [ativo]);

  return { desempenhoPorCurso: porCursoId, desempenhoCarregado: carregado };
}

// Conclusão geral ponderada pelo número de alunos de cada curso (0 a 100).
export function conclusaoGeral(desempenhoPorCurso, cursoIds = null) {
  let alunos = 0;
  let concluidos = 0;
  for (const [cursoId, item] of desempenhoPorCurso) {
    if (cursoIds && !cursoIds.has(Number(cursoId))) continue;
    alunos += item.totalAlunos;
    concluidos += (item.percentualConclusao / 100) * item.totalAlunos;
  }
  return alunos > 0 ? Math.round((concluidos / alunos) * 100) : 0;
}
