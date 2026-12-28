/** O horário de atendimento: dias e horas na tela, uma frase guardada. A frase é o que o site e os e-mails mostram. Dias de 0 (segunda) a 6 (domingo); horas em minutos. */
export const DAYS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
export const SHORT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const READY = [["Segunda a sexta", [0, 1, 2, 3, 4]], ["Segunda a sábado", [0, 1, 2, 3, 4, 5]], ["Todos os dias", [0, 1, 2, 3, 4, 5, 6]]];
export const FRESH = { days: [], from: 540, to: 1080 };
export const STEP = 30, END = 1440;

export const hourText = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
const from = (m) => `${Math.floor(m / 60) === 1 ? "da" : "das"} ${hourText(m)}`, to = (m) => `${Math.floor(m / 60) === 1 ? "à" : "às"} ${hourText(m)}`;
function daysText(days) {
  const d = [...days].sort((a, b) => a - b), names = d.map((i) => DAYS[i]);
  if (d.length === 7) return "todos os dias";
  if (d.length > 2 && d.at(-1) - d[0] === d.length - 1) return `de ${names[0]} a ${names.at(-1)}`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0];
}
/** Linhas sem dia ficam de fora. */
export function writeHours(rows) {
  const t = rows.filter((r) => r.days.length).map((r) => `${daysText(r.days)}, ${r.from === 0 && r.to === END ? "24 horas" : `${from(r.from)} ${to(r.to)}`}`).join("; ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/** A frase de volta em linhas, ou null se foi escrita de outro jeito. */
export function readHours(text) {
  const rows = String(text ?? "").toLowerCase().split("; ").map((part) => {
    const i = part.lastIndexOf(", "), when = part.slice(0, i), hours = part.slice(i + 2), m = hours.match(/^das? (\d+)h(\d\d)? (?:às|à) (\d+)h(\d\d)?$/), run = when.match(/^de (\S+) a (\S+)$/);
    const days = when === "todos os dias" ? DAYS.map((_, k) => k) : run ? DAYS.map((_, k) => k).filter((k) => k >= DAYS.indexOf(run[1]) && k <= DAYS.indexOf(run[2])) : when.split(/, | e /).map((n) => DAYS.indexOf(n));
    return { days, ...(hours === "24 horas" ? { from: 0, to: END } : { from: m ? m[1] * 60 + Number(m[2] || 0) : NaN, to: m ? m[3] * 60 + Number(m[4] || 0) : NaN }) };
  });
  return writeHours(rows).toLowerCase() === String(text ?? "").toLowerCase() && text ? rows : null;
}
