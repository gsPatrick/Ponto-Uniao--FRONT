/** Funções, datas e contas das missões. As regras ficam em lib/rules.js. Nada aqui conhece a tela nem a API. */
import { LIVE } from "@/lib/api";
import { CONFIRM_FROM, FIRST_RULES } from "@/lib/rules";

export const ROLES = [
  { id: "caixa", name: "Operador de caixa", rate: 20 },
  { id: "reposicao", name: "Reposição", rate: 18 },
  { id: "estoque", name: "Estoque", rate: 18 },
  { id: "padaria", name: "Padaria", rate: 19, training: true },
  { id: "hortifruti", name: "Hortifrúti", rate: 18 },
  { id: "pedidos", name: "Pedidos online", rate: 18 },
  { id: "limpeza", name: "Limpeza", rate: 17 },
  { id: "acougue", name: "Açougue", rate: 21, training: true },
  { id: "embalagem", name: "Embalagem", rate: 17 },
  { id: "producao", name: "Produção", rate: 18 },
  { id: "carga", name: "Carga e expedição", rate: 20 },
  { id: "atendimento", name: "Atendimento", rate: 18 },
  { id: "promotor", name: "Promoção de vendas", rate: 20 },
  { id: "inventario", name: "Inventário", rate: 20, seal: "confianca" },
  { id: "precos", name: "Pesquisa de preços", rate: 18, seal: "pontual" },
];
/** A função existe na lista de agora? */
export const known = (id) => ROLES.some((r) => r.id === id);
/** Com a API, a missão pode trazer uma função criada depois que esta tela abriu: aparece com nome neutro, e ninguém publica com ela. */
export const role = (id) => ROLES.find((r) => r.id === id) ?? (LIVE && id ? { id, name: "Outra função", rate: 0, inactive: true } : undefined);
/** As funções e o valor da hora também são regra. Só services/rules.js chama: troca o recheio da mesma lista. */
export const FIRST_ROLES = Object.freeze(ROLES.map((r) => ({ ...r })));
export const applyRoles = (list) => { ROLES.splice(0, ROLES.length, ...list.map((r) => ({ ...r }))); };

const pad = (n) => String(n).padStart(2, "0");
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (day) => new Date(`${day}T00:00`);
export const addDays = (day, n) => { const d = parse(day); d.setDate(d.getDate() + n); return iso(d); };
export const today = () => iso(new Date());
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const weekday = (day) => cap(parse(day).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""));
export const shortDate = (day) => parse(day).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
export function dayName(day) {
  if (day === today()) return "Hoje";
  if (day === addDays(today(), 1)) return "Amanhã";
  if (day === addDays(today(), -1)) return "Ontem";
  return cap(parse(day).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));
}
/** Versão curta, para cartões: nunca quebra em duas linhas. */
export const dayShort = (day) => ([0, 1].some((n) => day === addDays(today(), n)) ? dayName(day) : `${weekday(day)}, ${shortDate(day)}`);
/** 8.5 → "8h30"; 26 → "2h", já no dia seguinte. */
export const hourText = (h) => { const min = Math.round(h * 60); const r = min % 60; return `${Math.floor(min / 60) % 24}h${r ? pad(r) : ""}`; };
export const endOf = (m) => m.start + m.hours;
/** Uma missão de 24 horas termina sempre no dia seguinte, mesmo a que começa à meia-noite. */
export const nextDay = (m) => endOf(m) > 24 || m.hours >= 24;
const span = (m) => `${hourText(m.start)} às ${hourText(endOf(m))}`;
/** "22h às 4h do dia seguinte". Com a pessoa, inclui a hora extra que ela aceitou. */
export const fullTime = (m, p) => { const x = p ? { ...m, hours: agreed(m, p) } : m; return `${span(x)}${nextDay(x) ? " do dia seguinte" : ""}`; };
/** A versão curta. "8h às 8h" não diz nada: a de 24 horas vem inteira. */
export const time = (m) => (m.hours >= 24 ? fullTime(m) : span(m));
/** 4.5 → "4 h 30 min"; 4 → "4 horas". */
export function spanText(h) { const min = Math.round(h * 60); const [a, b] = [Math.floor(min / 60), min % 60]; return b ? `${a ? `${a} h ` : ""}${b} min` : `${a.toLocaleString("pt-BR")} ${a === 1 ? "hora" : "horas"}`; }
export const pay = (m) => m.rate * m.hours;
/** Sem o CEP da pessoa ou da loja, não há distância: nunca inventar. */
export const km = (n) => (n == null ? "Distância não informada" : `${n.toLocaleString("pt-BR")} km de você`);

/** startsAt, quando vem, é o instante exato: a loja pode estar em outro fuso. */
const startOf = (m) => (m.startsAt ? Date.parse(m.startsAt) : parse(m.date).getTime() + m.start * 36e5);
/** Horas que faltam para começar; negativo se já começou. */
export const hoursUntil = (m) => (startOf(m) - Date.now()) / 36e5;
/** "13 h 20 min" até começar. Vazio quando falta mais de um dia ou já começou. */
export const startsIn = (m) => { const min = Math.ceil(hoursUntil(m) * 60), [h, r] = [Math.floor(min / 60), min % 60]; return min <= 0 || min > 1440 ? "" : [h && `${h}\u00a0h`, r && `${r}\u00a0min`].filter(Boolean).join(" "); };
export const bySoonest = (a, b) => a.date.localeCompare(b.date) || a.start - b.start;
/** Mais perto primeiro. Sem distância conhecida, vai para o fim. */
export const byKm = (a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || bySoonest(a, b);
const at = (m) => startOf(m) / 36e5;
export const overlaps = (a, b) => at(a) < at(b) + b.hours && at(b) < at(a) + a.hours;

const closed = (p) => ["finalizada", "falta", "barrada"].includes(p.status);
export const toConfirm = (m) => !m.canceled && m.people.some((p) => p.status === "finalizada" && !p.hoursOk);
export const isOver = (m) => m.canceled || (m.people.length > 0 && m.people.every(closed)) || hoursUntil(m) + m.hours < 0;

/** Situação da missão para a empresa. */
export function missionStatus(m) {
  if (m.canceled) return "Cancelada";
  if (toConfirm(m)) return "Horas para confirmar";
  if (isOver(m)) return "Encerrada";
  if (m.people.some((p) => p.status === "presente")) return "Em andamento";
  const open = m.seats - m.people.length;
  return open === 0 ? "Equipe completa" : `${open} ${open === 1 ? "lugar aberto" : "lugares abertos"}`;
}

/** Mês de uma data ("2026-12") e o nome dele. */
export const monthKey = (day, back = 0) => { const d = parse(day); d.setDate(1); d.setMonth(d.getMonth() - back); return iso(d).slice(0, 7); };
export const monthName = (key) => cap(parse(`${key}-01`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
export const count = (n, one = "missão", many = "missões") => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;
/** O mesmo, sem deixar o número sozinho no fim da linha. */
export const countTight = (...a) => count(...a).replace(" ", "\u00a0");
/** Motivo escrito por alguém, seguido de outra frase: ganha o ponto final só quando falta. */
export const sentence = (text) => { const t = String(text ?? "").trim(); return !t || /[.!?…]$/.test(t) ? t : `${t}.`; };

/** 14.5 ↔ "14:30", para os campos de horário. */
/** Arredonda para o minuto antes de separar: 7,9999 é "08:00", nunca "07:60". */
export const clock = (h) => { const min = ((Math.round(h * 60) % 1440) + 1440) % 1440; return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`; };
export const toHours = (v) => { const [h, m] = v.split(":").map(Number); return h + m / 60; };

/** A presença só pode ser confirmada nas 12 horas antes; quem reserva dentro delas já confirmou. */
export { CONFIRM_FROM };
/** "Hoje, a partir das 20h": quando a confirmação abre. from: a regra da reserva. */
export function confirmOpens(m, from = CONFIRM_FROM) {
  const d = new Date(parse(m.date).getTime() + (m.start - from) * 36e5);
  return `${dayShort(iso(d)).toLowerCase()}, às ${hourText(d.getHours() + d.getMinutes() / 60)}`;
}

/** Horas entre dois horários "22:00" e "02:00", inclusive virando a meia-noite. */
export const between = (from, to) => (toHours(to) - toHours(from) + 24) % 24;
/** Que horas são agora, contadas a partir da meia-noite do dia da missão. */
export const nowAt = (m) => m.start - hoursUntil(m);
/** Horas combinadas com esta pessoa, com a hora extra que ela aceitou. */
export const agreed = (m, p) => m.hours + (p?.extra?.stage === "aceita" ? p.extra.hours : 0);
/** A regra que vale para esta missão: a do dia em que foi publicada, que ela leva consigo. Sem a cópia, a da versão 1. Nunca a de agora. */
export const ruleOf = (m, key) => m?.rules?.[key] ?? FIRST_RULES[key];
/** Horas que contam para o pagamento: do check-in ao check-out, dentro do combinado. Sem registro, vale o combinado. */
export function workedHours(m, p) {
  const all = agreed(m, p);
  if (p.in == null || p.out == null) return all;
  const real = Math.max(0, Math.min(p.out, m.start + all) - Math.max(p.in, m.start));
  return real >= all - ruleOf(m, "TOLERANCE") ? all : Math.round(real * 60) / 60;
}
/** O check-in e o check-out fizeram o valor mudar? */
export const cutShort = (m, p) => workedHours(m, p) < agreed(m, p);
