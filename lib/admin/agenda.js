/**
 * A agenda do admin: o que fazer, para quem e até quando. Uma linha por fila e por prazo, com os primeiros nomes.
 * Prazo só o que a API devolve (antecipação, dia do Pix, vencimento) ou o que vem de regra (resposta sobre dados). Sem prazo, há quanto tempo espera.
 */
import { addDays, iso, parse, today } from "@/lib/missions";
import { QUEUES, ago, until } from "@/lib/admin/queues";

export const WHEN = [["atrasado", "Atrasado"], ["hoje", "Hoje"], ["amanha", "Amanhã"], ["semana", "Esta semana"], ["depois", "Depois"], ["livre", "Sem prazo, mais antigos primeiro"]];
const PLACE = Object.fromEntries(WHEN.map(([id], i) => [id, i]));
const NAMES = 3;
const endOf = (day) => new Date(parse(day).getTime() + 864e5 - 1);
/** O instante em que vence. Só três filas têm; `rules` traz os dias para responder sobre dados. */
function dueOf(fila, item, rules) {
  if (item.situacao === "falhou") return null;
  if (item.responderAte || item.ate) return new Date(item.responderAte || item.ate);
  if (fila === "pixDaSemana") return endOf(item.date);
  if (fila === "faturasVencidas") return endOf(item.vencimento);
  if (fila === "lgpd") return endOf(addDays(iso(new Date(item.desde)), rules.prazoDosDados));
  return null;
}
function whenOf(due, now) {
  if (!due) return "livre";
  if (due < now) return "atrasado";
  const day = iso(due);
  return day === today() ? "hoje" : day === addDays(today(), 1) ? "amanha" : day <= addDays(today(), 7) ? "semana" : "depois";
}
const days = (d) => { const n = Math.round((parse(iso(d)) - parse(today())) / 864e5); return Math.abs(n); };
const inDays = (n) => `${n} ${n === 1 ? "dia" : "dias"}`;
function dueText(row, now) {
  const { fila, due, desde, quantos } = row;
  const late = quantos === 1 ? "Venceu" : "Venceram";
  if (!due) return quantos === 1 ? `Espera ${ago(desde, now)}` : `Esperam ${ago(desde, now)}`;
  if (fila === "faturasVencidas") return `${late} há ${inDays(days(due))}`;
  if (fila === "antecipacoes" || row.comHora) return until(due, now).replace(/^venceu/, late).replace(/^./, (c) => c.toUpperCase());
  if (due < now) return `${late} há ${inDays(days(due))}`;
  const n = days(due); return n === 0 ? "Até hoje" : n === 1 ? "Até amanhã" : `Até ${due.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, em ${inDays(n)}`;
}
const sum = (l) => l.reduce((t, x) => t + Math.round((x.total || 0) * 100), 0) / 100;
/** As linhas que a API já manda prontas, em GET /equipe/agenda. A ordem é a dela. */
const NO_HOUR = ["pixDaSemana", "pixParados", "faturasVencidas", "carteiras", "lgpd"];
function fromLines(lines, now) {
  return lines.filter(Boolean).flatMap((l) => {
    const q = QUEUES.find((x) => x.id === l.fila); if (!q || q.dentro) return [];
    const at = new Date(l.prazo ?? NaN), row = { id: l.id, fila: q.id, icon: q.icon, lado: q.lado, antes: !!q.antes, faz: q.faz, when: PLACE[l.quando] === undefined ? "livre" : l.quando, quantos: l.quantos || 0, names: (l.nomes ?? []).filter(Boolean), mais: l.mais || 0, total: l.total ?? null, alerta: l.alertas || 0, due: Number.isNaN(+at) ? null : at, desde: l.desde ?? now.toISOString(), comHora: !NO_HOUR.includes(q.id) };
    return [{ ...row, prazo: dueText(row, now) }];
  });
}
/** itens: { fila: [item] }, ou as linhas prontas da API. Devolve as linhas já na ordem de fazer. A soma de `quantos` é a contagem do menu. */
export function agendaOf(itens, rules, now = new Date()) {
  if (Array.isArray(itens)) return fromLines(itens, now);
  const rows = [];
  for (const q of QUEUES) {
    if (q.dentro) continue;
    const groups = new Map();
    for (const item of itens[q.id] || []) { const due = dueOf(q.id, item, rules), when = whenOf(due, now); if (!groups.has(when)) groups.set(when, []); groups.get(when).push({ ...item, due }); }
    for (const [when, list] of groups) {
      const due = when === "livre" ? null : list.reduce((a, x) => (x.due < a ? x.due : a), list[0].due), desde = list.reduce((a, x) => ((x.desde || x.pedidoEm) < a ? x.desde || x.pedidoEm : a), "9"), names = [...new Set(list.map((x) => x.nome))];
      const row = { id: `${q.id}-${when}`, fila: q.id, icon: q.icon, lado: q.lado, antes: !!q.antes, faz: q.faz, when, quantos: list.length, names: names.slice(0, NAMES), mais: list.length - Math.min(NAMES, names.length), total: list.some((x) => x.total) ? sum(list) : null, alerta: list.filter((x) => x.alerta).length, due, desde, comHora: list.some((x) => x.responderAte) };
      rows.push({ ...row, prazo: dueText(row, now) });
    }
  }
  return rows.sort((a, b) => PLACE[a.when] - PLACE[b.when] || (a.due && b.due ? a.due - b.due : 0) || b.antes - a.antes || (b.lado === "dinheiro") - (a.lado === "dinheiro") || a.desde.localeCompare(b.desde));
}
/** Nome comprido para em uma palavra inteira: o "e mais N" nunca some da linha. */
const short = (name) => { if (name.length <= 30) return name; const cut = name.slice(0, 29); return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/ (de|do|da|e)$/, "")}…`; };
/** "Ana Paiva, Caio Lima e mais 27". */
export const namesText = ({ names: all, mais }, names = all.map(short)) => (mais > 0 ? `${names.join(", ")} e mais\u00a0${mais.toLocaleString("pt-BR")}` : names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0]);
