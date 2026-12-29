/** Filtros de missão. Configurações e a tela Missões usam a mesma lista e guardam no mesmo lugar. */
import { ROLES, role } from "@/lib/missions";

export const WHERE = [
  { t: "choice", id: "distancia", name: "Distância máxima", text: "A partir do seu endereço.", options: [["1", "Até 1 km"], ["2", "Até 2 km"], ["5", "Até 5 km"], ["10", "Até 10 km"], ["20", "Até 20 km"], ["30", "Até 30 km"], ["60", "Até 60 km"], ["todas", "Sem limite"]] },
  { t: "choice", id: "minimo", name: "Valor mínimo", text: "Pelo total da missão.", options: [["0", "Qualquer"], ["70", "R$ 70"], ["100", "R$ 100"], ["150", "R$ 150"]] },
  { t: "switch", id: "liberadas", name: "Só funções liberadas", text: "Esconde as que pedem treinamento." },
];
export const WHAT = [
  { t: "chips", id: "funcoes", name: "Funções", all: "Todas", get options() { return ROLES.filter((r) => !r.inactive).map((r) => [r.id, r.name]); } }, // lida na hora: a equipe troca as funções
  { t: "chips", id: "dias", name: "Dias", all: "Todos", options: [["1", "Seg"], ["2", "Ter"], ["3", "Qua"], ["4", "Qui"], ["5", "Sex"], ["6", "Sáb"], ["0", "Dom"]] },
  { t: "chips", id: "periodos", name: "Período", all: "Todos", options: [["manha", "Manhã"], ["tarde", "Tarde"], ["noite", "Noite"]] },
];
export const NO_FILTERS = { distancia: "todas", minimo: "0", liberadas: false, funcoes: [], dias: [], periodos: [] };

/** Filtros ligados, um a um: { key, name, off } em que off é o que salvar para desligar. */
export function activeFilters(s) {
  return [...WHERE, ...WHAT].flatMap((f) => {
    const v = s[f.id];
    if (f.t === "switch") return v ? [{ key: f.id, name: f.name, off: { [f.id]: false } }] : [];
    if (f.t === "choice") {
      const label = f.options.find(([id]) => id === v)?.[1]; // valor fora da lista não derruba a tela: some dos filtros
      return v === NO_FILTERS[f.id] || !label ? [] : [{ key: f.id, name: f.id === "minimo" ? `A partir de ${label}` : label, off: { [f.id]: NO_FILTERS[f.id] } }];
    }
    if (!Array.isArray(v)) return [];
    return v.map((x) => ({ key: `${f.id}-${x}`, name: f.options.find(([id]) => id === x)?.[1] || role(x)?.name || x, off: { [f.id]: v.filter((y) => y !== x) } }));
  });
}
