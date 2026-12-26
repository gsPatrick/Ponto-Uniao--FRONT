/** As frases e os exemplos do site que dependem de uma regra. A redação é fixa; o que ela cita vem de `r`, as regras de agora (useLive). */
import { FIRST_ROLES } from "./missions.js";

const open = (r) => r.ROLES.filter((x) => !x.inactive);
/** As funções dos exemplos. A desligada sai, e outra entra no lugar. */
export const shown = (r, ids) => { const on = open(r); return [...ids.flatMap((id) => on.filter((x) => x.id === id)), ...on.filter((x) => !ids.includes(x.id))].slice(0, ids.length); };
/** A duração do exemplo, dentro do que uma missão pode ter. */
export const fitHours = (r, hours) => Math.min(Math.max(hours, r.HOURS_MIN), r.HOURS_MAX);
const clock = (h) => { const min = Math.round((h % 1) * 60); return `${Math.floor(h) % 24}h${min ? String(min).padStart(2, "0") : ""}`; };
export const period = (start, hours) => `${clock(start)} às ${clock(start + hours)}`;

const EXAMPLES = [
  { role: "reposicao", name: "Reposição de gôndola", place: "Mercado Exemplo", day: 1, when: "Terça", start: 14, hours: 4, distance: "2,4 km de você" },
  { role: "caixa", name: "Operador de caixa", place: "Padaria Exemplo", day: 3, when: "Quinta", start: 8, hours: 4, distance: "1,1 km de você" },
  { role: "estoque", name: "Apoio no estoque", place: "Loja Exemplo", day: 5, when: "Sábado", start: 9, hours: 6, distance: "3,8 km de você" },
];
/** O nome comprido vale enquanto a função é a de sempre. Trocada no painel, entra o nome dela. */
const nameOf = (role, e) => (role.id === e.role && role.name === FIRST_ROLES.find((f) => f.id === e.role)?.name ? e.name : role.name);
/** As missões de exemplo de quem trabalha: o valor é o da hora da função vezes as horas. */
export const examples = (r) => {
  const spare = shown(r, EXAMPLES.map((e) => e.role)).filter((x) => !EXAMPLES.some((e) => e.role === x.id));
  return EXAMPLES.flatMap((e) => {
    const role = open(r).find((x) => x.id === e.role) ?? spare.shift(), hours = fitHours(r, e.hours);
    return role ? [{ id: role.id, day: e.day, role: nameOf(role, e), place: e.place, when: `${e.when}, ${period(e.start, hours)}`, distance: e.distance, pay: role.rate * hours }] : [];
  });
};

export const companyText = (r) => `Você define a função, o horário e quantas pessoas precisa. ${r.BILLING ? "Paga por fatura, ou antes, com saldo," : "Paga antes, com saldo,"} e vê o total antes de publicar.`;

const trains = (r) => open(r).some((x) => x.training);
/** "Peça treinamento ou nota mínima", só com o que a empresa pode mesmo pedir. Sem nada, a vantagem some. */
export const needsText = (r) => {
  const can = [(r.COURSES || trains(r)) && "treinamento", (r.MIN_RATING.some((n) => n > 0) || open(r).some((x) => x.rating > 0)) && "nota mínima"].filter(Boolean);
  return can.length ? `Peça ${can.join(" ou ")} quando a função exigir.` : "";
};
export const rolesNote = (r) => (trains(r) ? "Algumas pedem um treinamento antes da primeira missão." : "");
