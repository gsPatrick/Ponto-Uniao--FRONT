/** Missões no painel: abas, filtros, avisos e a situação de cada pessoa, em palavras. */
import { ago } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { ROLES, dayShort, spanText, time, today } from "@/lib/missions";
import { has } from "@/lib/search";

export const openIn = (m) => (m.state === "proxima" ? m.seats - m.reservadas : 0);
export const TABS = [["hoje", "Hoje"], ["proximas", "Próximas"], ["passadas", "Passadas"]];
export const tabOf = (m) => (m.state === "cancelada" ? "passadas" : m.date === today() ? "hoje" : m.state === "proxima" ? "proximas" : "passadas");
const KINDS = {
  todas: ["Todas", () => true], agora: ["Agora", (m) => m.state === "acontecendo"], checkin: ["Sem check-in", (m) => m.semCheckin.length > 0], abertas: ["Com lugar aberto", (m) => openIn(m) > 0],
  faltas: ["Com falta", (m) => m.faltas > 0], canceladas: ["Canceladas", (m) => m.state === "cancelada"],
};
const IN = { hoje: ["todas", "agora", "checkin", "abertas"], proximas: ["todas", "abertas"], passadas: ["todas", "faltas", "canceladas"] };
export const KIND_IDS = Object.keys(KINDS);
/** [[id, nome, quantas]] da aba. */
export const kindsOf = (tab, list) => IN[tab].map((id) => [id, KINDS[id][0], list.filter(KINDS[id][1]).length]);
const wait = (m) => Math.max(0, ...m.semCheckin.map((p) => p.minutos)), RANK = { acontecendo: 0, proxima: 1, encerrada: 2, cancelada: 3 };
/** Hoje: primeiro quem não chegou, depois o que acontece agora, o que vem e o que terminou. As outras abas já vêm na ordem. */
export function missionList(all, { tab, kind, query }, people) {
  const out = all.filter((m) => tabOf(m) === tab && KINDS[kind][1](m) && (!query.trim() || has([m.name, m.empresa.nome, m.unidade.nome, ...people(m).map((p) => p.nome)].join(" "), query)));
  return tab === "hoje" ? out.sort((a, b) => wait(b) - wait(a) || RANK[a.state] - RANK[b.state] || a.start - b.start) : out;
}
const late = (min) => spanText(min / 60).replace(/ /g, "\u00a0");
export const lateText = (min) => `sem check-in há\u00a0${late(min)}`;
/** Quem não chegou, pelo nome: os dois primeiros e quantos mais. */
export function lateFlags(m) {
  const more = m.semCheckin.length - 2;
  return [...m.semCheckin.slice(0, 2).map((p) => `${p.nome}, ${lateText(p.minutos)}`), ...(more > 0 ? [`E mais ${more} sem check-in`] : [])];
}
/** A etiqueta do cartão: [texto, aparência]. O que pede atenção vem antes. */
export function stateTag(m) {
  const free = openIn(m);
  if (m.state === "cancelada") return ["Cancelada", "alerta"];
  if (m.faltas) return [plural(m.faltas, "falta", "faltas"), "alerta"];
  if (free) return [plural(free, "lugar aberto", "lugares abertos"), "alerta"];
  return m.state === "acontecendo" ? ["Agora", "agora"] : m.state === "encerrada" ? ["Terminou"] : ["Completa"];
}
/** Quantos U têm o ponto: quem chegou, quem trabalhou ou quem reservou. */
export const filledIn = (m) => (m.state === "acontecendo" ? m.chegaram : m.state === "encerrada" ? m.feitas : m.reservadas);
export const whenOf = (m) => !m.date ? "Sem data" : `${m.date === today() ? "Hoje" : dayShort(m.date)}, ${time(m)}`;
export const missionDay = (m) => !m.date ? "Sem data" : `${dayShort(m.date)}, ${time(m)}`;
export const countText = (m) => (m.state === "acontecendo" ? `${m.chegaram} de ${m.reservadas} ${m.reservadas === 1 ? "chegou" : "chegaram"}` : m.state === "encerrada" ? `${m.feitas} de ${plural(m.seats, "lugar", "lugares")}` : `${m.reservadas} de ${plural(m.seats, "lugar", "lugares")}`);
/** A frase ao lado da soma, no singular e no plural. */
export function daySummary(list) {
  const sum = (f) => list.reduce((t, m) => t + f(m), 0), on = list.filter((m) => m.state === "acontecendo"), gone = sum((m) => m.semCheckin.length), free = sum(openIn), off = sum((m) => m.faltas);
  return [on.length && `${on.length} agora`, gone && `${plural(gone, "pessoa", "pessoas")} sem check-in`, free && plural(free, "lugar aberto", "lugares abertos"), off && plural(off, "falta", "faltas")].filter(Boolean).join(", ") || "Tudo certo por aqui";
}
/** A mesma frase das passadas, com as contas da API. */
export const pastSummary = (r) => (r.totalDeFaltas ? plural(r.totalDeFaltas, "falta", "faltas") : "Tudo certo por aqui");
const PERSON = { reservada: "Reservou", confirmada: "Confirmou que vai", trabalhando: "Trabalhando", finalizada: "Trabalhou", cancelada: "Reserva cancelada", falta: "Faltou", analise: "Horas em desacordo", barrada: "Entrada negada", liberada: "Entrada negada, sem falta", justificada: "Falta justificada", desfeita: "Falta desfeita" };
export const personText = (p) => (p.status === "atrasada" ? lateText(p.minutos).replace(/^s/, "S") : PERSON[p.status]);
/** Quem ainda ocupa o lugar que a loja paga. */
export const counts = (p) => !["falta", "barrada", "liberada", "justificada", "cancelada"].includes(p.status);

/* Casos para decidir. */
export const CASE = { horas: "Horas em desacordo", entrada: "Entrada negada", falta: "Justificativa de falta" };
export const CASE_KINDS = [["todos", "Todos"], ["horas", "Horas"], ["entrada", "Entradas negadas"], ["falta", "Justificativas"]];
export const RESULT = { horas: { pessoa: "Valeu o horário da pessoa", loja: "Valeu o horário da loja", outro: "Valeu outro horário" }, entrada: { certa: "Não contou como falta", falta: "Contou como falta" }, falta: { aceitar: "Justificativa aceita", negar: "Justificativa não aceita", desfeita: "Falta desfeita" } };
export const resultText = (x) => RESULT[x.tipo][x.feito];
export const casePlace = (x) => [x.place, x.unit].filter(Boolean).join(", ") || "Sem loja";
export const caseMatches = (x, query) => !query.trim() || has([x.nome, x.place, x.unit, x.mission.name].join(" "), query);
/** Do que espera há mais tempo ao mais novo; os decididos, do último ao primeiro. */
export const caseList = (all, done) => Object.values(all).flat().filter((x) => !!x.feito === done).sort((a, b) => (done ? b.decididoEm.localeCompare(a.decididoEm) : (a.responderAte || a.desde).localeCompare(b.responderAte || b.desde)));

/** O desenho é o da função. A missão da API traz o id; sem ele, vale o nome. */
export const roleOf = (m) => m.role || ROLES.find((r) => r.name === m.name)?.id;
export const hourOfDay = (now = new Date()) => now.getHours();
/** [{ h, n }] das horas do dia que têm movimento, com uma folga: n é quanta gente trabalha naquela hora. */
export function peoplePerHour(list) {
  const on = list.filter((m) => m.state !== "cancelada" && m.date === today()), end = (m) => Math.min(24, m.start + m.hours);
  if (!on.length || !on.some((m) => m.hours > 0)) return []; // sem duração, não há coluna
  const from = Math.floor(Math.min(...on.map((m) => m.start))), to = Math.ceil(Math.max(...on.map(end)));
  return Array.from({ length: to - from }, (_, i) => ({ h: from + i, n: on.reduce((t, m) => t + (m.start < from + i + 1 && end(m) > from + i ? (m.state === "encerrada" ? m.feitas : m.reservadas) : 0), 0) }));
}
