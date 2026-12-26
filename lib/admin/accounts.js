/** Como cada conta aparece na lista e na ficha: a situação em uma palavra, os filtros e a ordem. */
import { count, dayShort, iso } from "@/lib/missions";

const day = (at) => dayShort(iso(new Date(at))).toLowerCase();
/** [texto, importante]. A mesma palavra na linha, no filtro e no alto da ficha. */
export function stateOf(c) {
  if (c.situacao === "encerrada") return ["Encerrada", false];
  if (c.situacao === "desativada") return ["Desativada", true];
  if (c.situacao === "bloqueada") return [c.origem === "divida" ? "Bloqueada por fatura vencida" : "Bloqueada", true];
  if (c.emVerificacao) return ["Em verificação", true];
  if (c.saidaPedidaEm) return [c.area === "empresa" ? "Quer encerrar" : "Quer sair", true];
  if (c.suspensao) return [`Suspensa até ${day(c.suspensao.ate)}`, true];
  return ["Ativa", false];
}
/** Tudo o que vale para a conta ao mesmo tempo, para o alto da ficha. */
export const statesOf = (c) => {
  const extra = [c.emVerificacao && "Em verificação", c.saidaPedidaEm && c.situacao !== "encerrada" && (c.area === "empresa" ? "Quer encerrar" : "Quer sair"), c.suspensao && `Suspensa até ${day(c.suspensao.ate)}`].filter(Boolean);
  return [...new Set([stateOf(c)[0], ...extra])];
};
/** O dia em que entrou, com o ano. */
export const since = (at) => new Date(at).toLocaleDateString("pt-BR");
const calm = (c) => stateOf(c)[0] === "Ativa";
export const KINDS = {
  autonomo: [["todos", "Todos", () => true], ["ativas", "Ativos", calm], ["suspensas", "Suspensos", (c) => !!c.suspensao], ["verificacao", "Em verificação", (c) => c.emVerificacao], ["sair", "Querem sair", (c) => !!c.saidaPedidaEm], ["desativadas", "Desativados", (c) => c.situacao === "desativada"]],
  empresa: [["todos", "Todas", () => true], ["ativas", "Ativas", calm], ["encerrar", "Querem encerrar", (c) => !!c.saidaPedidaEm], ["bloqueadas", "Bloqueadas", (c) => c.situacao === "bloqueada"], ["verificacao", "Em verificação", (c) => c.emVerificacao], ["desativadas", "Desativadas", (c) => c.situacao === "desativada" || c.situacao === "encerrada"]],
};
/** Quem pediu para sair vem primeiro, do pedido mais antigo; depois, pelo nome. */
export const byName = (a, b) => (a.saidaPedidaEm || "9").localeCompare(b.saidaPedidaEm || "9") || a.nome.localeCompare(b.nome, "pt-BR", { numeric: true });
export const done = (n) => (n ? `${count(n)} ${n === 1 ? "feita" : "feitas"}` : "Nenhuma missão ainda");
