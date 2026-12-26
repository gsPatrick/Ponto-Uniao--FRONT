/** O que a loja lê e responde em uma missão, a partir das regras da base. */
import { courseName } from "@/components/company/PersonSheet/PersonSheet";
import { jobOf, notOpenYet, opensOn } from "@/lib/booking";
import { actor, missionCost, ownMissions, pending, plural, priced, situation, toCheck, unitsOf } from "@/lib/company";
import { addDays, agreed, clock, dayShort, endOf, hourText, hoursUntil, isOver, nextDay, nowAt, role, ruleOf, time, toHours, workedHours } from "@/lib/missions";
import { readReport } from "@/lib/relato";
import { perkNames } from "@/lib/perks";
import { sealName } from "@/lib/rules";
import { issueOf } from "@/lib/worker";
import { rulesOf } from "@/services/rules";

export const first = (p) => p.name.split(" ")[0];
/** Hora do relógio. Aceita quem chegou antes da meia-noite de uma missão que começa à 0h. */
export const hourAt = (h) => hourText(h + 24);
/** O mesmo, no formato dos campos de horário. Arredonda antes, para 8,999 não virar "08:60". */
export const field = (h) => clock(Math.round((h + 24) * 60) / 60);
/** "08:10" e "12:00" → "8h10 às 12h". outDay: o dia da saída, quando a missão passa de 24 horas. */
export const range = (from, to, outDay) => `${hourText(toHours(from))} às ${hourText(toHours(to))}${outDay ? `, ${dayShort(outDay).toLowerCase()}` : ""}`;

/** Missões das unidades de quem está usando a conta. */
export function visible(missions, settings) {
  const all = ownMissions(missions, settings.unidades);
  if (!actor(settings).unidade) return all;
  const mine = new Set(unitsOf(settings).map((u) => u.id));
  return all.filter((m) => mine.has(m.unitId));
}

/** Passou da hora de sair e não há check-out. */
export const noExit = (m, p) => p.status === "presente" && !!issueOf(m, p);
const stuck = (m) => (m.canceled ? [] : m.people.filter((p) => noExit(m, p)));
/** Entrada negada que a loja ainda não respondeu. */
export const denied = (m) => (m.canceled ? [] : m.people.filter((p) => p.status === "barrada" && p.denied?.stage === "loja"));
/** Alguém ainda trabalha, mesmo depois do fim marcado (hora extra ou saída atrasada). */
const working = (m) => !m.canceled && m.people.some((p) => p.status === "presente" && !noExit(m, p));
export const ended = (m) => isOver(m) && !working(m);
/** Espera uma resposta da loja. */
export const asks = (m) => toCheck(m) || denied(m).length > 0 || stuck(m).length > 0;
/** Ainda há quem possa entrar ou sair: o código serve para alguma coisa. */
export const codeWorks = (m) => !ended(m) && (hoursUntil(m) + m.hours > 0 || working(m));

const CALLS = ["Conferir horários", "Confirmar horas", "Sem check-in"];
export function stateOf(m) {
  if (denied(m).length) return "Entrada negada";
  const base = situation(m);
  if (CALLS.includes(base)) return base;
  if (stuck(m).length) return "Sem check-out";
  if (closed(m)) return `Abre ${dayShort(opensOn(m)).toLowerCase()}`;
  return working(m) ? "Em andamento" : base;
}
/** Publicada, mas ainda não dá para reservar. */
export const closed = (m) => !m.canceled && notOpenYet(m);
/** "24 horas, 72 horas ou 7 dias": a suspensão cresce a cada falta, pela regra de quando a pessoa reservou. */
export const pauseText = (m, p) => rulesOf(p.ruleVersion, m.role).PAUSE_DAYS.map((d) => (d <= 3 ? `${d * 24} horas` : plural(d, "dia", "dias"))).join(", ").replace(/, ([^,]*)$/, " ou $1");
export const urgent = (state) => [...CALLS, "Entrada negada", "Sem check-out"].includes(state);

/** Custo da missão. Na hora extra, quem ainda está na loja entra pelo combinado. */
export const costNow = (m) => missionCost(m) + (isOver(m) && working(m) ? m.people.reduce((t, p) => t + (p.status === "presente" ? priced(m, agreed(m, p) * m.rate) : 0), 0) : 0);

/** O que só a loja resolve, com entrada negada na frente. */
export function todoOf(list) {
  const text = (m) => `${role(m.role).name}, ${m.unit}. ${dayShort(m.date)}, ${time(m)}`;
  return [
    ...list.filter((m) => denied(m).length).map((m) => ({ id: `n${m.id}`, mission: m.id, title: denied(m).length === 1 ? `${denied(m)[0].name} não conseguiu entrar` : `${denied(m).length} pessoas não conseguiram entrar`, text: text(m) })),
    ...pending(list),
    ...list.filter((m) => stuck(m).length).map((m) => ({ id: `o${m.id}`, mission: m.id, title: `${plural(stuck(m).length, "pessoa", "pessoas")} sem check-out`, text: text(m) })),
  ];
}

/** Horários informados que ainda vão acontecer: o check-in chegou da fila e a pessoa continua na loja. */
export function stillIn(m, p) {
  return readReport(m, p, p.issue).left > nowAt(m) + 1 / 60;
}
/** "amanhã, às 18h": quando as horas se confirmam sozinhas, se a empresa ligou isso em Cobrança. */
export function autoConfirm(m, p, hours) {
  const at = Math.max(endOf(m), p.out ?? 0) + Number(hours);
  if (!(at > nowAt(m))) return ""; // desligado ("nunca") ou o prazo já passou
  return `${dayShort(addDays(m.date, Math.floor(at / 24))).toLowerCase()}, às ${hourText(at)}`;
}
/** Horas que valem para o pagamento desta pessoa, depois de qualquer acerto. */
export const counted = (m, p) => (p.status === "analise" ? p.issue.hours : p.value != null ? p.value / m.rate : workedHours(m, p));

/** Dá para liberar a entrada: do momento em que o check-in abre até o fim da missão. */
export const canLetIn = (m, p) => !m.canceled && ["reservada", "confirmada"].includes(p.status) && hoursUntil(m) <= ruleOf(m, "CHECKIN_FROM") && hoursUntil(m) + m.hours > 0;
/** A missão acontece neste dia? Vale também para a que começou na véspera e vira a noite. */
export const covers = (m, day) => m.date === day || (nextDay(m) && m.date === addDays(day, -1));
/** Hora em que termina, para quem olha o dia seguinte. */
export const endsAt = (m) => hourText(endOf(m));

/** O que a missão pede: o que a função exige e o que a empresa escolheu. */
export function needsOf(m) {
  const job = jobOf(m);
  const courses = [...new Set([...(job.training ? [m.role] : []), ...(m.needs?.trainings || [])])];
  const seals = [...new Set([job.seal, m.needs?.seal].filter(Boolean))];
  return [
    ...(m.needs?.rating ? [`Nota ${m.needs.rating.toLocaleString("pt-BR")} ou mais`] : []),
    ...courses.map((id) => `Curso de ${courseName(id).toLowerCase()}`),
    ...seals.map((id) => `Conquista ${sealName(id)}`),
  ];
}
export const perksOf = perkNames;
/** "Hoje, às 9h15": quando foi publicada. */
export function postedAt(m) {
  if (!m.at) return "";
  const [day, hour] = m.at.split("T");
  return `${dayShort(day)}${hour ? `, às ${hourText(toHours(hour))}` : ""}`;
}
