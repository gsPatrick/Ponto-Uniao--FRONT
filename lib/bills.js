/** Regras das faturas da empresa. Nada aqui conhece a tela. */
import { agreed, count, hourText, hoursUntil, isOver, monthKey, monthName, parse, pay, role, shortDate, toHours } from "@/lib/missions";
import { cell, heads, number } from "@/lib/csv";
import { feeName } from "@/lib/fee";
import { fullDate, paper } from "@/lib/papers";
import { configAt } from "@/services/config";
import { BILLING, DUE_DAY, PAID_NOTICE_DAYS, TOPUP } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { can, monthCost, nameOfUnit, plural, toCheck } from "@/lib/company";
import { earned } from "@/lib/worker";

const DAY = 864e5;
/** Exemplos de recarga, em reais. A tela mostra só os que cabem no mínimo e no máximo da regra. */
export const topUpIdeas = ({ min, max }) => { const list = TOPUP.filter((n) => n >= min && n <= max); return list.length ? list : [min]; };
const cents = (n) => Math.round(n * 100) / 100;
/** 1250 → "1.250 horas"; 12.5 → "12 h 30 min". */
export function hoursText(n) {
  const min = Math.round(n * 60);
  const [h, rest] = [Math.floor(min / 60), min % 60];
  if (rest) return h ? `${h.toLocaleString("pt-BR")} h ${rest} min` : `${rest} min`;
  return `${h.toLocaleString("pt-BR")} ${h === 1 ? "hora" : "horas"}`;
}
export { fit } from "@/lib/themes";

/** Fatura com nome do mês, datas e situação: aberta, vencida ou paga. */
export function readBill(f, day) {
  const key = f.key || monthKey(day, -f.month);
  const next = monthKey(day, -f.month - 1);
  const due = f.vencimento || `${next}-${String(DUE_DAY).padStart(2, "0")}`;
  const left = Math.round((parse(due) - parse(day)) / DAY);
  return { ...f, key, name: monthName(key), closed: f.fechadaEm || `${next}-01`, due, left, waiting: f.status !== "Paga" && isWaiting(f.cobranca), state: f.status === "Paga" ? "paga" : left < 0 ? "vencida" : "aberta" };
}
/** Alguém disse que pagou o boleto e o banco ainda não confirmou. Depois de alguns dias, dá para pagar de outro jeito. Se quem confere é a nossa equipe, espera a resposta dela. */
export { PAID_NOTICE_DAYS as INFORMED_DAYS } from "@/lib/rules";
export const isWaiting = (c) => !!c?.informadaEm && (!!c.daEquipe || Date.now() - new Date(c.informadaEm) < PAID_NOTICE_DAYS * DAY);
/** O código ainda serve? O Pix vale um dia; o boleto, até o fim do vencimento. */
export const isLive = (c) => !!c && c.situacao === "aberta" && new Date(c.venceEm) > new Date();
const clockText = (at) => { const d = new Date(at); return hourText(d.getHours() + d.getMinutes() / 60); };
/** "2026-12-24T21:20:08Z" → o dia daqui, "2026-12-24". */
export const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** Até quando o código vale: "Vale até 25/12, às 14h30" ou "Vence em 28/12". */
export const chargeUntil = (c) => (c.metodo === "pix" ? `Vale até ${shortDate(dayOf(c.venceEm))}, às ${clockText(c.venceEm)}` : `Vence em ${shortDate(dayOf(c.venceEm))}`);
/** Nome curto para a frase: "novembro" ou "novembro, Centro" quando há uma fatura por unidade. */
export const shortName = (b, units = []) => `${b.name.split(" ")[0].toLowerCase()}${b.unidade ? `, ${unitName(units)(b.unidade)}` : ""}`;
/** Prazo em palavras: "Vence em 5 dias". */
/** Quem confirma o pagamento: o banco ou, sem banco no meio, a nossa equipe. */
export const whoConfirms = (b) => (b.cobranca?.daEquipe ? "a nossa equipe" : "o banco");
export function deadline(b) {
  const { state, left, paidOn, waiting } = b;
  if (waiting) return `Esperando ${whoConfirms(b)} confirmar`;
  if (state === "paga") return paidOn ? `Paga em ${shortDate(paidOn)}` : "Paga";
  if (left < 0) return `Venceu há ${plural(-left, "dia", "dias")}`;
  return left === 0 ? "Vence hoje" : left === 1 ? "Vence amanhã" : `Vence em ${left} dias`;
}
/** Quantos dias faltam para fechar o mês. */
export const closesIn = (day) => Math.round((parse(`${monthKey(day, -1)}-01`) - parse(day)) / DAY);

/** Soma por unidade ou função, da maior para a menor. */
export function group(items, by, name) {
  const sums = new Map();
  items.forEach((i) => { const x = sums.get(i[by]) || { value: 0, hours: 0, n: 0 }; sums.set(i[by], { value: cents(x.value + i.pay), hours: x.hours + i.hours, n: x.n + (i.people > 0) }); });
  return [...sums].map(([id, x]) => ({ id, name: name(id), text: `${count(x.n)}, ${hoursText(x.hours)}`, value: x.value })).sort((a, b) => b.value - a.value);
}
export const unitName = (units) => (id) => nameOfUnit(units, id);

/** A fatura em papel, para ver e baixar. */
export function billPaper(f, day, s) {
  const b = readBill(f, day);
  const name = unitName(s.unidades);
  const taxa = f.papel?.nomeDaTaxa ?? configAt(b.closed).empresa.nomeDaTaxa;
  return paper({
    kind: "fatura", when: b.closed, data: { mes: b.name.toLowerCase() }, signed: f.papel,
    hero: ["Total da fatura", brl(b.total)], status: b.state === "paga" ? { text: b.paidOn ? `Paga em ${fullDate(b.paidOn)}` : "Paga", tone: "certo" } : b.state === "vencida" ? { text: "Vencida", tone: "alerta" } : { text: "Em aberto", tone: "espera" },
    fields: [["Empresa", s.razao || s.nome], ["CNPJ", s.cnpj], ["Fechada em", fullDate(b.closed)], ["Vencimento", fullDate(b.due)], ...(b.unidade ? [["Unidade", name(b.unidade)]] : []), ["Número do pedido", s.pedido], ["Nota fiscal", b.notaFiscal]],
    rows: [{ title: "Missões do mês", ...(!b.items.length && { text: "Nenhuma missão neste mês." }) }, ...b.items.map((i) => { const what = i.roleName || role(i.role).name; return [i.text || what, brl(i.pay), { date: shortDate(i.date), sub: [i.text && what, name(i.unit), i.people > 0 && plural(i.people, "pessoa", "pessoas"), i.hours > 0 && hoursText(i.hours)].filter(Boolean).join(", ") }]; })],
    sums: b.taxa > 0 ? [["Missões", brl(cents(b.total - b.taxa))], [taxa, brl(b.taxa)]] : [], total: ["Total", brl(b.total)],
  });
}
export const receiptPaper = (b, s) => paper({
  kind: "comprovante", when: b.paidOn, signed: b.papel,
  hero: ["Valor pago", brl(b.total)], status: { text: "Pagamento recebido", tone: "certo" },
  fields: [["Pago por", s.razao || s.nome], ["CNPJ", s.cnpj], ["Pago em", fullDate(b.paidOn)], ["Forma", b.method], ["Fatura", b.name], ["Nota fiscal", b.notaFiscal]],
  rows: [],
});

/** Planilha: uma linha por missão cobrada. */
export const billSheet = (bills, units) => `\ufeff${["Fatura;Situação;Data;Unidade;Função;Pessoas;Horas;Valor",
  ...bills.flatMap((b) => [...b.items.map((i) => [b.name, b.status, i.date, unitName(units)(i.unit), i.roleName || role(i.role).name, i.people].map(cell).concat(number(i.hours), number(i.pay)).join(";")),
    ...(b.taxa > 0 ? [[b.name, b.status, "", "", b.papel?.nomeDaTaxa ?? feeName(), ""].map(cell).concat("", number(b.taxa)).join(";")] : [])])].join("\r\n")}`;

/** Faturas ainda não pagas, da que vence primeiro à última. */
export const openBills = (invoices, day) => invoices.map((f) => readBill(f, day)).filter((b) => b.state !== "paga").sort((a, b) => a.due.localeCompare(b.due));
/** Existe fatura vencida? É o que mantém a conta bloqueada. */
export const owesLate = (invoices, day) => openBills(invoices, day).some((b) => b.state === "vencida");

const NAMES = 3;
/** Quem pode mexer com dinheiro: "Sônia Prates e Rui Tavares". Convite pendente não conta. */
/** whole: só quem cuida de todas as unidades, que são os que veem a fatura da empresa inteira. */
export function whoPays(s, whole = false) {
  const names = s.gestores.filter((g) => !g.convite && !(whole && g.unidade) && can({ ...s, quem: g.id }, "dinheiro")).map((g) => g.nome);
  if (names.length > NAMES) return `${names.slice(0, NAMES).join(", ")} e mais ${names.length - NAMES}`;
  return names.join(", ").replace(/, ([^,]*)$/, " e $1");
}

/** O que entra na fatura. Missão paga com saldo já foi cobrada ao publicar. */
export const billable = (list) => list.filter((m) => !m.prepaid);
/** A fatura do mês que está correndo, pelas horas reais. Falta e pessoa barrada não somam nada. */
export function currentBill(list, day) {
  const mine = billable(list);
  const { done, booked } = monthCost(mine, day);
  const here = mine.filter((m) => !m.canceled && monthKey(m.date) === monthKey(day));
  const work = here.flatMap((m) => m.people.filter((p) => ["finalizada", "analise"].includes(p.status)).map((p) => ({ value: earned(m, p), hours: earned(m, p) / m.rate, ok: p.status === "finalizada" && p.hoursOk })));
  const sure = cents(work.filter((x) => x.ok).reduce((t, x) => t + x.value, 0));
  return {
    done: cents(done), booked: cents(booked), sure, check: Math.max(0, cents(done - sure)), hours: work.reduce((t, x) => t + x.hours, 0),
    wait: here.filter((m) => isOver(m) && toCheck(m)).length, paid: cents(monthCost(list.filter((m) => m.prepaid), day).done),
  };
}

/** Saldo de cada unidade. A cadastrada sem saldo entra com zero; a removida só aparece se sobrou dinheiro nela. */
export function balances(company, units, all = true) {
  const { wallet = {}, moves = [] } = company;
  const row = (id, name, gone) => ({ id, name, gone, value: wallet[id] || 0, last: moves.find((v) => v.unit === id && v.kind === "recarga")?.at });
  const gone = all ? Object.keys(wallet).filter((id) => wallet[id] && !units.some((u) => u.id === id)) : [];
  return [...units.map((u) => row(u.id, u.nome, false)), ...gone.map((id) => row(id, id, true))];
}
/** "2026-12-15T10:05" → "15/12, às 10h05". Só a data, quando não há hora. */
export const stamp = (at) => { const [day, hour] = at.split("T"); return `${shortDate(day)}${hour ? `, às ${hourText(toHours(hour))}` : ""}`; };
export const KINDS = [["recarga", "Recargas"], ["missao", "Missões"], ["estorno", "Estornos"], ["devolucao", "Devoluções"], ["ajuste", "Correções"]];
const TITLE = 48;
/** Junta frases com ponto só onde falta: "Combinado. Caixa", "Tudo certo? Caixa". */
export const joined = (parts) => parts.map((x) => x?.trim()).filter(Boolean).map((x, i, all) => (i < all.length - 1 && !/[.!?…]$/.test(x) ? `${x}.` : x)).join(" ");
const isShort = (text) => text.length <= TITLE;
/** O motivo longo do estorno, para o corpo do item. Vazio quando já coube no título. */
export const moveWhy = ({ kind, text }) => (kind === "estorno" && !isShort(text) ? text : "");
/** O que aconteceu em um movimento do saldo, em poucas palavras. */
export const moveName = ({ kind, text }) => (kind === "recarga" && ["Pix", "Boleto"].includes(text) ? `Recarga por ${text === "Pix" ? text : text.toLowerCase()}` : kind === "estorno" ? (!isShort(text) ? "Estorno" : `Estorno: ${text.toLowerCase()}`) : text);

/** "Pessoas R$ 240,00. Taxa do Ponto União R$ 24,00." Vazio em movimento sem taxa. */
export const partsText = ({ value, fee }) => (fee ? `Pessoas ${brl(Math.abs(cents(value - fee)))}. ${feeName()} ${brl(Math.abs(fee))}` : "");
const partCells = ({ value, fee }) => (fee ? [number(cents(value - fee)), number(fee)] : ['""', '""']);
/** Com a fatura desligada, a da API aparece sempre: antes de vencer, porque já fechou e foi avisada, e depois de paga, por causa do comprovante. A de exemplo, só vencida. */
export function shownBills(invoices, day) {
  if (BILLING) return invoices;
  const late = openBills(invoices, day).filter((b) => b.state === "vencida" || b.fechadaEm).map((b) => b.id);
  return invoices.filter((f) => f.fechadaEm || late.includes(f.id));
}

/** O que voltou para o saldo, no mesmo formato de notCharged. Motivo escrito por extenso vai para o detalhe: título é curto. */
export const refunded = (moves = []) => moves.filter((v) => v.kind === "estorno").map((v) => (isShort(v.text) ? { ...v, reason: v.text, detail: v.detail || "" } : { ...v, reason: "Outro motivo", detail: joined([v.text, v.detail]) }));
/** Pago por fatura: o que deixou de ser cobrado, calculado missão por missão. */
export function notCharged(list) {
  return billable(list).flatMap((m) => {
    const row = (id, reason, value, who = "") => ({ id: `${m.id}-${id}`, unit: m.unitId, reason, value: cents(value), charged: m.taxa > 0, at: m.date, by: "", detail: [role(m.role).name, who].filter(Boolean).join(", ") });
    if (m.canceled) return [row("cancelada", "Missão cancelada", pay(m) * m.seats, plural(m.seats, "lugar", "lugares"))];
    const empty = isOver(m) && hoursUntil(m) <= 0 ? m.seats - m.people.length : 0;
    return [
      ...(empty > 0 ? [row("vazias", "Lugares não ocupados", pay(m) * empty, plural(empty, "lugar", "lugares"))] : []),
      ...m.people.flatMap((p) => {
        if (p.status === "falta") return [row(p.id, "Falta", pay(m), p.name)];
        if (p.status === "barrada") return [row(p.id, "Não entrou na loja", pay(m), p.name)];
        // Só depois de conferida a hora: antes disso o valor ainda pode mudar.
        const left = p.status === "finalizada" && p.hoursOk ? cents(agreed(m, p) * m.rate - earned(m, p)) : 0;
        return left > 0 ? [row(p.id, "Horas não trabalhadas", left, p.name)] : [];
      }),
    ];
  }).sort((a, b) => b.at.localeCompare(a.at));
}
/** Soma por motivo, da maior para a menor. */
export function byReason(rows) {
  const sums = new Map();
  rows.forEach((r) => { const x = sums.get(r.reason) || { value: 0, n: 0 }; sums.set(r.reason, { value: x.value + r.value, n: x.n + 1 }); });
  return [...sums].map(([id, x]) => ({ id, name: id, text: plural(x.n, "vez", "vezes"), value: cents(x.value) })).sort((a, b) => b.value - a.value);
}

const line = (texts, v) => `${[...texts.map(cell), ...partCells(v), number(v.value)].join(";")}`;
export const moveSheet = (moves, units) => `\ufeff${[heads(["Data", "Unidade", "Movimento", "Quem fez", "Pessoas", feeName(), "Valor"]),
  ...moves.map((v) => line([v.at.replace("T", " "), unitName(units)(v.unit), [moveName(v), moveWhy(v)].filter(Boolean).join(": "), v.by || "Automático"], v))].join("\r\n")}`;
export const refundSheet = (rows, units) => `\ufeff${[heads(["Data", "Unidade", "Motivo", "Detalhe", "Pessoas", feeName(), "Valor"]),
  ...rows.map((r) => line([r.at.replace("T", " "), unitName(units)(r.unit), r.reason, r.detail], r))].join("\r\n")}`;
