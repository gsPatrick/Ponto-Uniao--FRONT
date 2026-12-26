/** As funções na tela de Sistema: o que mudou em cada uma, dito em palavras, e a criação de uma nova. */
import { sayRule } from "@/lib/admin/units";
import { sealName } from "@/lib/rules";
import { BY_ROLE, RULE } from "@/lib/ruleList";
import { brl } from "@/lib/themes";

export const MOST_ROLES = 60;
/** "Açougue", "Açougue e Padaria", "Açougue, Padaria e mais 3". */
export const namesOf = (list) => (list.length > 3 ? `${list.slice(0, 2).map((r) => r.name).join(", ")} e mais ${list.length - 2}` : list.map((r) => r.name).join(", ").replace(/, ([^,]*)$/, " e $1"));
/** Os nomes das regras dentro de uma função. As mesmas de BY_ROLE, na ordem da tela. O teste acusa a que faltar. */
export const ROLE_PARTS = [
  ["Valor", [["RATE_KIND", "Quem escolhe o valor"], ["RATE_MIN", "Nunca menos que"], ["RATE_MAX", "Nunca mais que"], ["COMPANY_FEE", "Taxa da empresa"], ["BONUS", "Opções de adicional"]]],
  ["Missão", [["HOURS_MIN", "Duração mínima"], ["HOURS_MAX", "Duração máxima"], ["SEATS_MAX", "Lugares por missão"], ["MONTHS_AHEAD", "Publicar com antecedência"], ["MIN_RATING", "Nota que a loja pode pedir"], ["BOOK_AHEAD", "Quando abre para reservar"], ["ROW_MAX", "Missões seguidas no mesmo lugar"]]],
  ["Entrada e saída", [["CHECKIN_FROM", "Chegar antes"], ["CHECKOUT_UNTIL", "Sair depois"], ["TOLERANCE", "Tolerância"], ["EXTRA_MAX", "Tempo a mais"]]],
  ["Presença e faltas", [["CONFIRM_FROM", "Confirmação abre"], ["CONFIRM_UNTIL", "Confirmação fecha"], ["PAUSE_UNCONFIRMED", "Suspensão de quem não confirma"], ["CANCEL_UNTIL", "Cancelar sem falta"], ["PAUSE_DAYS", "Suspensão por falta"], ["UNDO_ABSENCE", "Prazo para a loja desfazer"]]],
];
export const ROLE_NAMES = Object.fromEntries(ROLE_PARTS.flatMap(([, rows]) => rows));
export const ownOf = (r) => Object.keys(r.rules ?? {}).filter((k) => BY_ROLE.includes(k) && r.rules[k] !== undefined && r.rules[k] !== null);

const ask = (r) => [r.training && "curso", r.seal && `conquista ${sealName(r.seal)}`].filter(Boolean).join(" e ") || "nada";
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** [{ id, name, from, to }] do que mudou entre duas listas de funções. */
export function sayRoles(before, after) {
  const out = [], put = (id, name, from, to) => { if (from !== to) out.push({ id: `ROLES.${id}`, name, from, to }); };
  for (const b of after) {
    const a = before.find((x) => x.id === b.id);
    if (!a) { out.push({ id: `ROLES.${b.id}`, name: b.name, from: "Não existia", to: `Função nova, ${brl(b.rate)} por hora` }); continue; }
    put(`${b.id}.name`, "Nome da função", a.name, b.name);
    put(`${b.id}.rate`, `${b.name}: valor da hora`, brl(a.rate), brl(b.rate));
    put(`${b.id}.on`, b.name, a.inactive ? "Desligada" : "Ligada", b.inactive ? "Desligada" : "Ligada");
    put(`${b.id}.ask`, `${b.name}: o que pede`, ask(a), ask(b));
    for (const k of BY_ROLE) if (!same(a.rules?.[k], b.rules?.[k])) put(`${b.id}.${k}`, `${b.name}: ${ROLE_NAMES[k].toLowerCase()}`, sayOwn(k, a.rules?.[k]), sayOwn(k, b.rules?.[k]));
  }
  const ids = (l) => l.filter((x) => before.some((y) => y.id === x.id)).map((x) => x.id);
  if (!same(ids(before), ids(after))) out.push({ id: "ROLES.order", name: "Ordem das funções", from: "Como estava", to: "Nova ordem" });
  return out;
}
const sayOwn = (k, v) => (v === undefined || v === null ? "Segue o geral" : sayRule(RULE[k], v));
/** Uma função nova, com um código que ninguém vê e que não se repete. */
export function newRole(list, name, rate) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "funcao";
  let id = base, n = 2; while (list.some((r) => r.id === id)) id = `${base}-${n++}`;
  return { id, name: name.trim(), rate };
}
