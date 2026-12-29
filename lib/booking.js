/**
 * O que decide se dá para reservar uma missão, além do lugar e dos requisitos: quando ela abre e quantas seguidas a pessoa já tem na loja.
 * As regras entram por parâmetro. Quem chama passa as que valem agora, porque a reserva é uma ação nova.
 */
import { addDays, role, shortDate, today } from "@/lib/missions";
import { rulesFor, rulesNow, rulesOf } from "@/services/rules";

const SEARCH = 366;
/** ahead: dias à frente. max: missões seguidas, 0 desliga. scope: "unidade" ou "empresa". rest: dias livres que recomeçam a conta. */
export const bookingRules = ({ BOOK_AHEAD, ROW_MAX, ROW_SCOPE, ROW_REST } = rulesNow().values) => ({ ahead: BOOK_AHEAD, max: ROW_MAX, scope: ROW_SCOPE, rest: ROW_REST });

/** O que a pessoa aceita ao reservar, e que fica com a reserva até o fim. */
const TERMS = ["CONFIRM_FROM", "CONFIRM_UNTIL", "CANCEL_UNTIL", "PAUSE_DAYS", "PAUSE_UNCONFIRMED", "ABSENCE_WINDOW", "SHIRT_REQUIRED"];
export const termsOf = (values) => ({ ...Object.fromEntries(TERMS.map((k) => [k, values[k]])), SHIRT_REQUIRED: needsShirt(values) });
/** A camiseta é pedida para começar? Com a parte Camiseta desligada, ninguém tem como pedir a sua. */
export const needsShirt = (values) => !!(values.SHIRT && values.SHIRT_REQUIRED);
/** Sem a camiseta, nem reserva? */
export const shirtToBook = (values) => needsShirt(values) && !!values.SHIRT_TO_BOOK;
export const noShirtToBook = (m, settings) => !settings?.camisetaEm && shirtToBook(rulesFor(m.role));
export const sameTerms = (a, b) => JSON.stringify(termsOf(a)) === JSON.stringify(termsOf(b));
/** Uma regra desta reserva: a do dia em que a pessoa reservou, mesmo que o painel tenha trocado depois. Sem reserva, a de agora. */
export const termOf = (me, key, roleId) => (me ? me.rules?.[key] ?? rulesOf(me.ruleVersion, roleId)[key] : rulesFor(roleId)[key]);
/** A função como estava quando a missão foi publicada: curso e conquista que ela pede. Trocar no painel vale para as próximas. Sem missão (só a função), a de agora. */
export const jobOf = (m) => (m.id ? rulesOf(m.ruleVersion).ROLES?.find((r) => r.id === m.role) : null) ?? role(m.role);
/** A mesma coisa para o lugar que ela perdeu: a reserva já não está na missão. */
export const lostTerm = (m, key) => m.lostRules?.[key] ?? rulesOf(1, m.role)[key];

/** O dia em que a missão abre para reservar, pela regra da publicação; a que ainda não foi publicada (sem id), pela de agora. A API manda pronto em `opensOn`. */
export const opensOn = (m) => m.opensOn || addDays(m.date, -(m.id ? rulesOf(m.ruleVersion, m.role) : rulesFor(m.role)).BOOK_AHEAD);
export const notOpenYet = (m) => opensOn(m) > today();

/** A que passa da meia-noite ocupa também o dia seguinte. */
const lastDay = (m) => addDays(m.date, Math.ceil((m.start + m.hours) / 24) - 1);
/** As missões seguidas em volta de `extra`, ela inclusive: emenda as de antes com as de depois. */
function runWith(list, extra, rest) {
  const all = [...list, extra].sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  let run = [], end = "";
  for (const m of all) {
    if (run.length && m.date > addDays(end, rest)) {
      if (run.includes(extra)) return run;
      run = [];
    }
    end = run.length && end > lastDay(m) ? end : lastDay(m);
    run.push(m);
  }
  return run;
}
const COUNTS = ["reservada", "confirmada", "presente", "analise", "finalizada"];
const samePlace = (a, b, scope) => (a.companyId && b.companyId ? a.companyId === b.companyId : a.place === b.place) && (scope === "empresa" || a.unit === b.unit);
/** null se cabe. Se não, { max, scope, back }: o primeiro dia, depois desta, em que a pessoa pode ter missão ali. */
export function rowLimit(m, missions, who, { max, scope, rest } = bookingRules(rulesFor(m.role))) {
  if (!max) return null;
  const mine = missions.filter((x) => x.id !== m.id && !x.canceled && samePlace(x, m, scope) && x.people.some((p) => p.id === who && COUNTS.includes(p.status)));
  const fits = (x) => runWith(mine, x, rest).length <= max;
  if (fits(m)) return null;
  for (let n = 1; n <= SEARCH; n++) { const date = addDays(m.date, n); if (fits({ date, start: 0, hours: 1 })) return { max, scope, back: date }; }
  return { max, scope, back: null };
}
export const rowText = ({ max, scope, back }) => `O limite é de ${max} ${max === 1 ? "missão seguida" : "missões seguidas"} na mesma ${scope === "empresa" ? "empresa" : "loja"}.${back ? ` Aqui, você pode ter missão de novo a partir de ${shortDate(back)}.` : ""}`;
export const opensText = (m) => `Esta missão abre para reservar em ${shortDate(opensOn(m))}.`;
