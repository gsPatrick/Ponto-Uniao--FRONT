/**
 * Feriados nacionais e os horários que costumam pedir um adicional.
 * As datas fixas e as que andam com a Páscoa. Feriado de cidade ou de estado não entra.
 * [EX] As sugestões de adicional são exemplo nosso, até o cliente definir. Nada aqui conhece a tela.
 */
import { addDays, dayShort, hourText, iso, parse } from "@/lib/missions";
import { BONUS, HOLIDAY_BONUS, NIGHT_BONUS, NIGHT_FROM, NIGHT_TO, OPTIONAL_BONUS, SUNDAY_BONUS } from "@/lib/rules";

const FIXED = {
  "01-01": "Ano-Novo", "04-21": "Tiradentes", "05-01": "Dia do Trabalho", "09-07": "Independência", "10-12": "Nossa Senhora Aparecida",
  "11-02": "Finados", "11-15": "Proclamação da República", "11-20": "Consciência Negra", "12-25": "Natal",
};
/** Dias contados a partir da Páscoa. optional: ponto facultativo, não é feriado. */
const MOVING = [[-48, "Carnaval", true], [-47, "Carnaval", true], [-2, "Sexta-feira Santa"], [60, "Corpus Christi", true]];

/** Domingo de Páscoa do ano, pelo cálculo gregoriano. */
export function easter(year) {
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return iso(new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1));
}
/** { name, optional } do dia, ou null. */
export function holidayOf(day) {
  const fixed = FIXED[day.slice(5)];
  if (fixed) return { name: fixed, optional: false };
  const start = easter(Number(day.slice(0, 4)));
  const found = MOVING.find(([n]) => addDays(start, n) === day);
  return found ? { name: found[1], optional: !!found[2] } : null;
}

/** Em porcentagem. A equipe pode trocar os adicionais oferecidos: vale o maior da lista que não passe da sugestão. */
const suggested = (kind) => ({ noite: NIGHT_BONUS, domingo: SUNDAY_BONUS, facultativo: OPTIONAL_BONUS, feriado: HOLIDAY_BONUS })[kind];
const fit = (kind, offered) => Math.max(0, ...offered.filter((b) => b <= suggested(kind)));

/** O que há de diferente em um dia de missão. Se ela vira a noite, o dia seguinte também conta. */
function marks(day, start, hours) {
  return (start + hours > 24 ? [day, addDays(day, 1)] : [day]).flatMap((d) => {
    const h = holidayOf(d);
    if (h) return [{ kind: h.optional ? "facultativo" : "feriado", text: `${dayShort(d)}: ${h.name}${h.optional ? ", ponto facultativo" : ""}` }];
    return parse(d).getDay() === 0 ? [{ kind: "domingo", text: "Tem domingo" }] : [];
  });
}
/** offered: os adicionais que a função aceita. Sugestão de adicional: { value, reasons, some } ou null. some: só parte dos dias tem motivo. */
export function suggestBonus(days, start, hours, offered = BONUS) {
  const night = start < NIGHT_TO ? `Começa antes das ${hourText(NIGHT_TO)}` : start + hours > NIGHT_FROM ? `Passa das ${hourText(NIGHT_FROM)}` : "";
  const each = days.map((d) => marks(d, start, hours));
  const all = [...(night ? [{ kind: "noite", text: night }] : []), ...each.flat()];
  if (!all.length) return null;
  const value = Math.max(...all.map((m) => fit(m.kind, offered)));
  if (!value) return null;
  return { value, reasons: [...new Set(all.map((m) => m.text))], some: !night && each.some((m) => !m.length) };
}
