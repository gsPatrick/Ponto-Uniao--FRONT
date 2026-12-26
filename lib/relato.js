/** De "08:10 às 12:00" para as horas que contam. A mesma conta de utils/relato.js, na API. Nada aqui conhece a tela. */
import { addDays, agreed, between, clock, dayShort, workedHours } from "@/lib/missions";

const DAY = 24;
/** Em missão que ocupa quase o dia todo, só chegar até duas horas antes do início ainda é "chegou cedo". */
const EARLY = 2;
/** Hora da chegada, contada da meia-noite do dia da missão. 23:50 para uma missão das 0h é a noite anterior; 21:00 para uma de 18 horas das 8h é atraso. */
export function arrival(m, p, from) {
  const after = between(clock(m.start), from);
  return m.start + (after <= 12 || (after < agreed(m, p) && DAY - after > EARLY) ? after : after - DAY);
}
/** O dia do calendário em que esta hora cai. */
export const dayAt = (m, hour) => addDays(m.date, Math.floor(Math.round(hour * 60) / 1440));
/**
 * report: { from, to, outDay? }. max: o maior tempo que cabe. Devolve { came, left, span, days }.
 * days: os dias possíveis da saída, quando o horário sozinho não diz: missão com hora extra que passa de 24 horas. Sem resposta, span é 0.
 */
export function readReport(m, p, { from, to, outDay }, max = agreed(m, p)) {
  if (!from || !to) return { came: m.start, left: m.start, span: 0, days: [] };
  const came = arrival(m, p, from), short = between(from, to), long = short + DAY;
  const both = short > 0 && long <= max + 1e-6, days = both ? [short, long].map((h) => dayAt(m, came + h)) : [];
  const span = both ? [0, short, long][days.indexOf(outDay) + 1] : short || (long <= max + 1e-6 ? long : 0);
  return { came, left: came + span, span, days };
}
/** O que vai junto com os horários, só quando a missão pode chegar a 24 horas. */
export const withDay = (m, p, left) => (agreed(m, p) >= DAY ? { outDay: dayAt(m, left) } : {});
/** Horas que contam, dentro do combinado. */
export const reportHours = (m, p, { came, left, span }) => (span ? workedHours(m, { ...p, in: came, out: left }) : 0);
export const dayOptions = (days) => days.map((d) => [d, dayShort(d)]);
