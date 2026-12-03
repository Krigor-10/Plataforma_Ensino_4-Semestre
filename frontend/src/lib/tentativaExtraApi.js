import { apiRequest } from "./api.js";

// Tentativa extra paga (30/11, docs/historico/tentativa-extra/).
export async function comprarTentativaExtra(avaliacaoId) {
  return apiRequest("/TentativasExtras", { method: "POST", body: JSON.stringify({ avaliacaoId }) });
}

export async function obterPrecoTentativaExtra() {
  return apiRequest("/TentativasExtras/preco");
}

// So o Admin.
export async function atualizarPrecoTentativaExtra(preco) {
  return apiRequest("/TentativasExtras/preco", { method: "PUT", body: JSON.stringify({ preco }) });
}
