import { ASSUNTOS_CHAMADO } from "../../../shared/assuntosChamado.js";
import { parseApiDate } from "./format.js";

/* Auxiliares dos Panoramas (docs/historico/dashboards, 01/12). */

export function plural(n, um, varios) {
  return `${n} ${n === 1 ? um : varios}`;
}

// "há 3 horas" / "há 2 dias" / "agora há pouco".
export function tempoDesde(data, agora = new Date()) {
  const quando = parseApiDate(data);
  if (!quando) return "";
  const minutos = Math.max(0, Math.floor((agora.getTime() - quando.getTime()) / 60000));
  if (minutos < 60) return "agora há pouco";
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${plural(horas, "hora", "horas")}`;
  return `há ${plural(Math.floor(horas / 24), "dia", "dias")}`;
}

/* Linha "N chamados abertos" do bloco "Precisa da sua atenção" (Admin e
   Coordenador; o professor não recebe chamados). Resume os assuntos mais
   comuns e a idade do mais antigo. null quando não há chamado aberto. */
export function itemChamadosAbertos(chamados, abrir) {
  if (!Array.isArray(chamados) || chamados.length === 0) return null;

  // Só o assunto (nunca o nome do curso): "Pagamento (2) · Outro assunto (1)".
  const porAssunto = new Map();
  chamados.forEach((chamado) => {
    const rotulo = ASSUNTOS_CHAMADO.find((item) => item.valor === Number(chamado.assunto))?.curto || "Outro assunto";
    porAssunto.set(rotulo, (porAssunto.get(rotulo) || 0) + 1);
  });
  const assuntos = [...porAssunto.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([rotulo, total]) => `${rotulo} (${total})`);

  const maisAntigo = chamados.reduce((antigo, chamado) => {
    const data = parseApiDate(chamado.criadoEm);
    return data && (!antigo || data < antigo) ? data : antigo;
  }, null);
  const idade = maisAntigo ? tempoDesde(maisAntigo) : "";

  return {
    titulo: `${plural(chamados.length, "chamado aberto", "chamados abertos")}`,
    detalhe: [assuntos.join(" · "), idade ? `o mais antigo ${idade}` : ""].filter(Boolean).join(" · "),
    abrir: () => abrir(chamados.length === 1 ? `/app/chamados/${chamados[0].id}` : "/app/chamados")
  };
}

// Valor curto para o cartão de KPI (que é estreito): sem centavos e, a partir
// de mil, "R$ 1,2 mil". O valor exato fica na tela Inscrições.
export function dinheiroCurto(valor) {
  const numero = Number(valor) || 0;
  if (Math.abs(numero) >= 1000) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 }).format(numero);
  }
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(numero);
}
