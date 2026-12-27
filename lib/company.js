/** O que a área da empresa calcula a partir das missões. */
import { addDays, bySoonest, dayShort, hoursUntil, isOver, missionStatus, monthKey, monthName, pay, role, time, toConfirm, workedHours } from "@/lib/missions";
import { BILLING, LIMIT_WARN, SEAT_WARN } from "@/lib/rules";
import { cell, heads, number } from "@/lib/csv";
import { feeName, withFee } from "@/lib/fee";
import { brl } from "@/lib/themes";
import { earned } from "@/lib/worker";
import { noSino } from "@/lib/config/avisos";
import { configNow } from "@/services/config";
import { getSnapshot } from "@/services/missions";
import { companyStore } from "@/services/settings";

/** Horas: lugar aberto tão perto do início pede atenção. Muda com a regra. */
export { SEAT_WARN as SOON } from "@/lib/rules";
export const ALL = "todas";
export const plural = (n, one, many) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;

/** O nome da unidade. A que já foi removida vem da API em `unidadesAntigas`: missão, extrato e fatura de antes ainda apontam para ela. */
export const nameOfUnit = (units, id) => (units.find((u) => u.id === id) ?? companyStore.get().unidadesAntigas?.find((u) => u.id === id))?.nome || id;
/** Missões da empresa, com o nome atual de cada unidade. */
export const ownMissions = (missions, units, unit = ALL) => missions
  .filter((m) => m.company === "modelo" && (unit === ALL || m.unit === unit))
  .map((m) => ({ ...m, unitId: m.unit, unit: nameOfUnit(units, m.unit) })).sort(bySoonest);

export const isLive = (m) => !m.canceled && hoursUntil(m) <= 0 && hoursUntil(m) + m.hours > 0;
/** Lugares ainda abertos; missão que já começou ou foi cancelada não conta. */
export const openSeats = (m) => (m.canceled || hoursUntil(m) <= 0 ? 0 : Math.max(0, m.seats - m.people.length));
export const awaiting = (m) => m.people.filter((p) => p.status === "finalizada" && !p.hoursOk);
/** Quem informou os horários por faltar o check-in ou o check-out, à espera da loja. */
export const reported = (m) => m.people.filter((p) => p.status === "analise" && p.issue?.stage === "loja");

/** O que só a empresa pode resolver, do mais urgente ao menos. */
export function pending(list) {
  const where = (m) => `${role(m.role).name}, ${m.unit}. ${dayShort(m.date)}, ${time(m)}`;
  return [
    ...list.filter((m) => openSeats(m) && hoursUntil(m) < SEAT_WARN).map((m) => ({ id: `v${m.id}`, mission: m.id, title: `${openSeats(m) === 1 ? "Falta" : "Faltam"} ${plural(openSeats(m), "pessoa", "pessoas")}`, text: where(m) })),
    ...list.filter((m) => reported(m).length).map((m) => ({ id: `a${m.id}`, mission: m.id, title: "Confira os horários informados", text: where(m) })),
    ...list.filter((m) => missing(m).length).map((m) => ({ id: `s${m.id}`, mission: m.id, title: `${plural(missing(m).length, "pessoa", "pessoas")} sem check-in`, text: where(m) })),
    ...list.filter(toConfirm).map((m) => ({ id: `h${m.id}`, mission: m.id, title: `Confirme as horas de ${plural(awaiting(m).length, "pessoa", "pessoas")}`, text: where(m) })),
  ];
}

/** Terminou e alguém ficou sem check-in: a loja diz se faltou. */
export const missing = (m) => (m.canceled ? [] : m.people.filter((p) => late(m, p) && !isLive(m)));
/** Missões que esperam uma resposta da loja. */
export const toCheck = (m) => !m.canceled && (awaiting(m).length > 0 || reported(m).length > 0 || missing(m).length > 0);

const DONE = ["finalizada", "analise"];
/** Situação em poucas palavras, do que mais precisa da loja ao que menos precisa. */
export function situation(m) {
  if (m.canceled) return "Cancelada";
  if (reported(m).length) return "Conferir horários";
  if (awaiting(m).length) return "Confirmar horas";
  if (missing(m).length) return "Sem check-in";
  if (isOver(m)) return m.people.length ? "Encerrada" : "Ninguém reservou";
  return isLive(m) ? "Em andamento" : missionStatus(m);
}
/** O que a empresa paga quando a pessoa recebe este valor: a taxa é a que valia na publicação. */
export const priced = (m, value) => withFee(value, m.taxa ?? 0);
/** Quanto a missão custa, com a taxa: depois dela, o que foi trabalhado; antes, com todos os lugares ocupados. */
export function missionCost(m) {
  if (m.canceled) return 0;
  return isOver(m) ? m.people.reduce((t, p) => t + (DONE.includes(p.status) ? priced(m, earned(m, p)) : 0), 0) : priced(m, pay(m)) * m.seats;
}
/** Gasto do mês, com a taxa: o que já foi trabalhado e o que está reservado. */
export function monthCost(list, day) {
  const here = list.filter((m) => !m.canceled && monthKey(m.date) === monthKey(day));
  const sum = (fn) => here.reduce((t, m) => t + m.people.reduce((x, p) => x + fn(m, p), 0), 0);
  return {
    done: sum((m, p) => (DONE.includes(p.status) ? priced(m, earned(m, p)) : 0)),
    booked: sum((m, p) => (["reservada", "confirmada", "presente"].includes(p.status) && !isOver(m) ? priced(m, pay(m)) : 0)),
  };
}

export function numbers(list) {
  const next = list.filter((m) => !m.canceled && hoursUntil(m) + m.hours > 0);
  const seats = next.reduce((t, m) => t + m.seats, 0);
  const taken = next.reduce((t, m) => t + m.people.length, 0);
  const people = list.flatMap((m) => m.people.map((p) => ({ ...p, hours: workedHours(m, p) })));
  const rated = people.filter((p) => p.rating);
  return {
    seats, taken,
    people: new Set(people.map((p) => p.id)).size,
    hours: Math.round(people.filter((p) => p.hoursOk).reduce((t, p) => t + p.hours, 0)),
    rating: rated.length ? (rated.reduce((t, p) => t + p.rating, 0) / rated.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "–",
  };
}

const first = (name) => name.split(" ")[0];
const names = (list) => list.map((p) => first(p.name)).join(", ").replace(/, ([^,]*)$/, " e $1");

/** Avisos do sino: o que a empresa escolheu receber e só o que o papel da pessoa pode ver. Desligar não esconde os obrigatórios; o papel, sim. */
export function companyNotices(list, settings, bill, day) {
  const { done, booked } = monthCost(list, day);
  const limit = limitOf(settings), used = limit ? (done + booked) / limit : 0;
  const todo = pending(list), money = can(settings, "dinheiro");
  const kind = (k) => todo.filter((t) => (k === "v") === (t.id[0] === "v"));
  const { avisos } = configNow(), bell = (id, must) => noSino(avisos, "empresa", settings, id, must);
  const news = (getSnapshot().events || []).filter((e) => e.to === "empresa" && bell("", e.must)).map(({ id, title, text, mission, href }) => ({ id, title, text, mission, href }));
  const here = list.filter((m) => !isOver(m)).map((m) => [m, m.people.filter((p) => p.status === "presente")]).filter(([, p]) => p.length);
  return [
    ...news,
    ...(can(settings, "publicar") && bell("vagas") ? kind("v") : []),
    ...(bell("chegadas") ? here.map(([m, p]) => ({ id: `c${m.id}${p.length}`, mission: m.id, title: `${names(p)} ${p.length === 1 ? "chegou" : "chegaram"}`, text: `${role(m.role).name}, ${m.unit}. ${time(m)}` })) : []),
    ...(can(settings, "horas") && bell("horas", true) ? kind("h") : []),
    ...(bell("faturas", true) && used > LIMIT_WARN / 100 ? [{ id: `l${monthKey(day)}${limit}${used > 1}`, title: used > 1 ? "Limite do mês passou" : "Perto do limite do mês", text: `${brl(done + booked)} de ${brl(limit)}, com as reservas.`, ...(money && { href: "/empresa/faturas?aba=gastos" }) }] : []),
    ...(BILLING && money && bell("faturas", true) && bill ? [{ id: bill.id, title: "Fatura em aberto", text: `${monthName(monthKey(day, -bill.month))}, ${brl(bill.total)}.`, href: `/empresa/faturas?fatura=${bill.id}` }] : []),
  ];
}

/** A hora chegou e a pessoa não fez o check-in. */
export const late = (m, p) => hoursUntil(m) <= 0 && ["reservada", "confirmada"].includes(p.status) && (isLive(m) ? "Não chegou" : "Sem check-in");

/** Quem vem hoje, na ordem do horário. */
export const teamOf = (list, day) => list.filter((m) => m.date === day && !m.canceled).flatMap((m) => m.people.map((p) => ({ p, m })));

/** Quem já terminou e ainda não recebeu nota; os mais recentes primeiro. */
export const toRate = (list) => list.flatMap((m) => m.people.filter((p) => p.status === "finalizada" && !p.rating && !p.gone).map((p) => ({ p, m }))).reverse();

/** Notas que a loja já deu, da mais nova à mais antiga. */
export const ratedOf = (list) => list.flatMap((m) => m.people.filter((p) => p.rating > 0 && !p.gone).map((p) => ({ p, m }))).reverse();

/** Lugares ocupados nos próximos sete dias em cada unidade. */
export function byUnit(list, units, day) {
  const end = addDays(day, 7);
  return units.map((u) => {
    const next = list.filter((m) => m.unitId === u.id && !m.canceled && !isOver(m) && m.date < end);
    return { ...u, missions: next.length, seats: next.reduce((t, m) => t + m.seats, 0), taken: next.reduce((t, m) => t + m.people.length, 0) };
  });
}

const YEAR = 12;
/** Os últimos doze meses. Mês sem fatura entra vazio. */
export const costMonths = (invoices, day, done) => Array.from({ length: YEAR }, (_, i) => {
  const back = YEAR - 1 - i;
  const key = monthKey(day, back);
  const bills = invoices.filter((f) => -f.month === back); // uma por unidade, quando a empresa separa
  return { key, date: key, label: monthName(key).slice(0, 3), total: back ? bills.reduce((t, f) => t + f.total, 0) : done, now: !back, empty: back > 0 && !bills.length };
});

/** Planilha: uma linha por pessoa que já trabalhou. */
export const costSheet = (list) => [heads(["Data", "Unidade", "Função", "Pessoa", "Horário", "Pessoa recebe", feeName(), "Total", "Horas confirmadas"]),
  ...list.filter((m) => !m.canceled).flatMap((m) => m.people.filter((p) => DONE.includes(p.status)).map((p) => [m.date, m.unit, role(m.role).name, p.name, time(m)].map(cell).concat([earned(m, p), priced(m, earned(m, p)) - earned(m, p), priced(m, earned(m, p))].map(number), cell(p.hoursOk ? "Sim" : "Não")).join(";")))].join("\r\n");

/** Média das notas, "4,6"; traço se ainda não há nenhuma. */
export const average = (reviews) => (reviews.length ? (reviews.reduce((t, r) => t + r.stars, 0) / reviews.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "–");

/** O que cada papel pode fazer na conta. */
export const ACCESS = {
  dono: ["Responsável", "Pode tudo, inclusive excluir a conta."],
  gerente: ["Gerente", "Publica missões, confirma horas e avalia."],
  get financeiro() { return ["Financeiro", BILLING ? "Vê gastos e faturas. Não publica." : "Cuida do saldo e vê os gastos. Não publica."]; },
};
/** Papel que esta tela ainda não conhece: aparece como Gestor e não faz nada, até a tela atualizar. Fica fora das listas de papéis. */
export const OTHER = "outro";
Object.defineProperty(ACCESS, OTHER, { enumerable: false, value: ["Gestor", "Atualize a página para ver o que este papel faz."] });
export const GIVE = ["gerente", "financeiro"];

/** O que cada papel faz. Toda tela pergunta a can() antes de mostrar uma ação. */
const POWERS = { dono: ["publicar", "missoes", "horas", "avaliar", "dinheiro", "conta", "pessoas"], gerente: ["publicar", "missoes", "horas", "avaliar"], financeiro: ["dinheiro"], [OTHER]: [] };
/** Quem está usando a conta da empresa agora. */
export const actor = (s) => s.gestores.find((g) => g.id === s.quem) || s.gestores.find((g) => g.papel === "dono") || s.gestores[0] || { id: "", nome: s.nome, papel: "dono", unidade: "" };
export const can = (s, what) => (POWERS[actor(s).papel] ?? []).includes(what);
/** O limite do mês é da empresa inteira: só vê o valor quem cuida do dinheiro de todas as unidades. 0: sem limite, ou a pessoa não pode ver. */
export const limitOf = (s) => (can(s, "dinheiro") && !actor(s).unidade && Number(s.limite)) || 0;
/** Unidades que a pessoa cuida: todas, ou só a dela. */
export const unitsOf = (s) => { const { unidade } = actor(s); return unidade ? s.unidades.filter((u) => u.id === unidade) : s.unidades; };
/** A função recebe missão nova? A desligada continua valendo nas missões que já existem. */
export const roleOpen = (id) => !role(id)?.inactive && !(getSnapshot()?.company.closed || []).includes(id);
/** Paga antes, com saldo por unidade, ou depois, por fatura. Com a fatura desligada, toda empresa paga antes. */
export const prepaid = (s) => !BILLING || s.modo === "saldo";
/** O que quem usa a conta enxerga: a fatura da empresa inteira é de quem cuida de todas as unidades. */
export const seenBills = (invoices, s) => { const { unidade } = actor(s); return unidade ? invoices.filter((f) => f.unidade === unidade) : invoices; };
export const walletOf = (data, unit) => data.company.wallet?.[unit] || 0;
