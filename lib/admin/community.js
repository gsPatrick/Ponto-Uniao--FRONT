/** Como a moderação lê cada item: por que está aqui, quantas denúncias e o que a pessoa vai ler. */
import { isOut } from "@/services/admin/comunidade";
import { has } from "@/lib/search";

export const TABS = [["fazer", "Para decidir"], ["fora", "Fora do ar"]];
export const KINDS = [
  ["todos", "Tudo", () => true], ["denuncia", "Denunciadas", (x) => x.denuncias.length > 0], ["analise", "Para aprovar", (x) => x.situacao === "analise"], ["contestacao", "Pediram revisão", (x) => !!x.contestacao],
];
export const inTab = (x, tab) => (tab === "fora" ? !!x.feito && isOut(x) : !x.feito);
export const postList = (all, { tab, kind, query }) => { const test = KINDS.find(([id]) => id === kind)?.[2] || (() => true); return all.filter((x) => inTab(x, tab) && (tab === "fora" || test(x)) && (!query.trim() || has(`${x.nome} ${x.texto}`, query))).sort((a, b) => (tab === "fora" ? (b.mudouEm || b.desde).localeCompare(a.mudouEm || a.desde) : b.denuncias.length - a.denuncias.length || a.desde.localeCompare(b.desde))); };
const times = (n) => (n === 1 ? "Denunciada 1 vez" : `Denunciada ${n.toLocaleString("pt-BR")} vezes`);
export const whatOf = (x) => (x.tipo === "perfil" ? "Perfil" : x.pai ? "Comentário" : "Publicação");
export const whyHere = (x) => (x.denuncias.length ? (x.tipo === "perfil" ? times(x.denuncias.length).replace("Denunciada", "Denunciado") : times(x.denuncias.length)) : x.contestacao ? "Pediu para rever" : x.situacao === "analise" ? "Espera aprovação" : x.tipo === "perfil" ? "Só pode ler" : "Fora do ar");
/** [[motivo, quantas, [textos]]], do mais citado ao menos. nomes: motivos de useConfig().comunidade. */
export function reportsOf(x, nomes) {
  const by = new Map(); for (const d of x.denuncias) { const at = by.get(d.motivo) || [0, []]; at[0] += 1; if (d.texto) at[1].push(d.texto); by.set(d.motivo, at); }
  return [...by].map(([id, [n, textos]]) => [nomes.find(([k]) => k === id)?.[1] || "Outro motivo", n, textos]).sort((a, b) => b[1] - a[1]);
}
