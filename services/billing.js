/**
 * O dinheiro da empresa que depende do banco ou da nossa equipe: códigos para pagar, recargas,
 * contestações e o encerramento. Os dados têm o formato da API; ligar a API muda só este arquivo.
 *
 * cobrança: { id, metodo, codigo, valor, venceEm, situacao, criadaEm, por, informadaEm, informadaPor, bill | unit }
 */
import { INFORMED_DAYS, billable, isLive, isWaiting } from "@/lib/bills";
import { closingOf } from "@/lib/closing";
import { actor, ownMissions, prepaid } from "@/lib/company";
import { addDays, parse, today } from "@/lib/missions";
import { earned } from "@/lib/worker";
import { editCompany, getSnapshot, payBill as settleBill, topUp } from "@/services/missions";
import { companyStore } from "@/services/settings";

const HOUR = 36e5;
const PIX_HOURS = 24;
const SLIP_DAYS = 3;
const WAYS = { pix: "Pix", boleto: "Boleto" };
const refuse = (code, message, status = 409) => Object.assign(new Error(message), { code, status });
const me = () => actor(companyStore.get()).nome;
const now = () => new Date().toISOString();
const billOf = (id) => getSnapshot().company.invoices.find((f) => f.id === id);
const editBill = (id, change) => editCompany((c) => ({ invoices: c.invoices.map((f) => (f.id === id ? { ...f, ...change(f) } : f)) }));
const topUpsOf = (c) => c.recargas || [];

function charge(way, valor, name, due, extra) {
  const least = addDays(today(), SLIP_DAYS);
  const end = due > least ? due : least;
  return {
    id: `c${Date.now()}`, metodo: way, codigo: `DEMONSTRACAO SEM VALOR ${way.toUpperCase()} ${name}`, valor, situacao: "aberta", criadaEm: now(), por: me(), informadaEm: null, informadaPor: "",
    venceEm: new Date(way === "pix" ? Date.now() + PIX_HOURS * HOUR : parse(addDays(end, 1)).getTime() - 1000).toISOString(), ...extra,
  };
}

/** O código para pagar a fatura. Abrir de novo devolve o mesmo, enquanto ele vale. */
export async function chargeBill(id, way, { due, name }) {
  const f = billOf(id);
  if (f.status === "Paga") throw refuse("ja-paga", "Esta fatura já foi paga.");
  if (isWaiting(f.cobranca)) throw refuse("pagamento-informado", `${f.cobranca.informadaPor} informou que já pagou esta fatura. Espere o banco confirmar.`);
  if (isLive(f.cobranca) && f.cobranca.metodo === way && f.cobranca.valor === f.total) return f.cobranca;
  const made = charge(way, f.total, name, due, { bill: id });
  editBill(id, () => ({ cobranca: made }));
  return made;
}
/** Demonstração: o banco avisa que o pagamento caiu. */
export async function payBill(id, way) {
  if (billOf(id).status === "Paga") throw refuse("ja-paga", "Esta fatura já foi paga.");
  settleBill(id, WAYS[way]);
}
/** "Já paguei o boleto": não dá baixa, só avisa os outros gestores. on false desfaz. */
export async function informPaid(made, on) {
  const change = on ? { informadaEm: now(), informadaPor: me() } : { informadaEm: null, informadaPor: "" };
  if (made.unit) return editCompany((c) => ({ recargas: topUpsOf(c).map((r) => (r.id === made.id ? { ...r, ...change } : r)) }));
  if (billOf(made.bill).status === "Paga") throw refuse("ja-paga", "Este pagamento já foi confirmado.");
  editBill(made.bill, (f) => ({ cobranca: { ...f.cobranca, ...change } }));
}

/** O código para pôr saldo. O mesmo pedido, em Pix ou boleto, aparece uma vez só na tela. */
export async function chargeTopUp(unit, value, way) {
  if (companyStore.get().encerramentoPedidoEm) throw refuse("empresa-encerrando", "A empresa está sendo encerrada, então não dá para pôr saldo.", 422);
  const list = topUpsOf(getSnapshot().company);
  const same = (r) => r.unit === unit && r.valor === value && r.por === me() && !r.informadaEm;
  const live = list.find((r) => same(r) && r.metodo === way && isLive(r));
  if (live) return live;
  const made = charge(way, value, "SALDO", "", { unit });
  editCompany((c) => ({ recargas: [made, ...topUpsOf(c).filter((r) => !same(r))] }));
  return made;
}
/** Demonstração: a recarga foi paga e entra no saldo. */
export async function payTopUp(made) {
  await topUp(made.unit, made.valor, WAYS[made.metodo], made.por);
  editCompany((c) => ({ recargas: topUpsOf(c).filter((r) => r.id !== made.id) }));
}

/** A empresa aponta uma cobrança errada. */
export async function contest({ bill, item, motivo, texto }) {
  const { contestadas } = companyStore.get();
  if (contestadas.some((c) => c.item.id === item.id)) throw refuse("ja-contestada", "Esta missão já foi contestada.");
  companyStore.save({ contestadas: [{ id: `d${Date.now()}`, bill, item, motivo, texto, data: today(), situacao: "analise", resposta: "", credito: null }, ...contestadas] });
}
export async function withdrawContest(id) {
  const { contestadas } = companyStore.get();
  const found = contestadas.find((c) => c.id === id);
  if (found && (found.situacao || "analise") !== "analise") throw refuse("ja-respondida", "A equipe já respondeu esta contestação.", 422);
  companyStore.save({ contestadas: contestadas.filter((c) => c.id !== id) });
}
/** Demonstração: a equipe responde a contestação mais recente. Aceita, vira crédito na fatura aberta, no saldo ou na próxima. */
export function answerContest(ok) {
  const s = companyStore.get();
  const c = s.contestadas.find((x) => (x.situacao || "analise") === "analise");
  if (!c) return;
  const credito = ok ? c.item.pay : null;
  companyStore.save({ contestadas: s.contestadas.map((x) => (x.id === c.id ? { ...x, situacao: ok ? "aceita" : "negada", credito, resposta: ok ? "Você tem razão. O valor virou crédito." : "O check-in e o check-out confirmam as horas cobradas." } : x)) });
  if (!ok) return;
  const used = () => companyStore.save({ contestadas: companyStore.get().contestadas.map((x) => (x.id === c.id ? { ...x, usado: true } : x)) });
  if (billOf(c.bill)?.status !== "Paga") editBill(c.bill, (f) => {
    const total = Math.round((f.total - credito) * 100) / 100;
    used();
    return { total, cobranca: null, items: [...f.items, { ...c.item, id: c.id, people: 0, hours: 0, pay: -credito, text: "Crédito de contestação" }], ...(!total && { status: "Paga", paidOn: today(), method: "Crédito" }) };
  });
  else if (prepaid(s)) { used(); topUp(c.item.unit, credito, "Contestação aceita", "", "estorno"); }
}

/** A última fatura: tudo o que já foi confirmado e ainda não entrou em nenhuma. */
function closeLastBill() {
  const { missions, company } = getSnapshot();
  const billed = new Set(company.invoices.flatMap((f) => f.items.map((i) => i.mission)));
  const items = billable(ownMissions(missions, companyStore.get().unidades)).filter((m) => !m.canceled && m.date.slice(0, 7) === today().slice(0, 7) && !billed.has(m.id)).map((m) => {
    const done = m.people.filter((p) => p.status === "finalizada" && p.hoursOk);
    const value = done.reduce((t, p) => t + earned(m, p), 0);
    return { id: `u${m.id}`, mission: m.id, date: m.date, role: m.role, unit: m.unitId, people: done.length, hours: value / m.rate, pay: value };
  }).filter((i) => i.pay > 0);
  if (!items.length) return;
  const sum = (k) => Math.round(items.reduce((t, i) => t + i[k], 0) * 100) / 100;
  editCompany((c) => ({ invoices: [{ id: `f0-${Date.now()}`, month: 0, missions: items.length, hours: sum("hours"), total: sum("pay"), items, status: "Em aberto", fechadaEm: today() }, ...c.invoices] }));
}
/** Pedir para encerrar a empresa. Devolve { situacao, pendencias, devolver, pagar }; sem nada a acertar, encerra na hora. */
export async function requestClose() {
  const look = () => closingOf(getSnapshot(), companyStore.get());
  if (companyStore.get().encerramentoPedidoEm) throw refuse("ja-pedido", "O encerramento já foi pedido.");
  const { podePedir, impede } = look();
  if (!podePedir) throw refuse("empresa-com-pendencia", impede.map((p) => p.texto).join(" "), 422);
  companyStore.save({ encerramentoPedidoEm: now() });
  editCompany(() => ({ recargas: [] }));
  closeLastBill();
  const left = look();
  return left.pendencias.length ? left : { ...left, situacao: "encerrada" };
}
export async function giveUpClose() {
  if (!companyStore.get().encerramentoPedidoEm) throw refuse("sem-pedido", "O encerramento não foi pedido.", 422);
  companyStore.save({ encerramentoPedidoEm: "" });
}

/** Demonstração: o suporte devolve o saldo e os créditos. Sem mais nada a acertar, a empresa fica encerrada. */
export async function finishClose() {
  for (const [unit, value] of Object.entries(getSnapshot().company.wallet || {})) if (value > 0) await topUp(unit, -value, "Saldo devolvido", "", "devolucao");
  companyStore.save({ contestadas: companyStore.get().contestadas.map((c) => (c.credito ? { ...c, usado: true } : c)) });
  const left = closingOf(getSnapshot(), companyStore.get());
  return left.pendencias.length ? left : { ...left, situacao: "encerrada" };
}

/* Situações de Simular. */
const DAY = 24 * HOUR;
const firstOpen = () => getSnapshot().company.invoices.find((f) => f.status !== "Paga");
export function demoWaiting(on) {
  const f = firstOpen();
  if (!f) return;
  editBill(f.id, () => ({ cobranca: on ? charge("boleto", f.total, "FATURA", "", { bill: f.id, por: "Rui Tavares", informadaEm: now(), informadaPor: "Rui Tavares" }) : null }));
}
/** Uma fatura por unidade: divide a primeira em aberto, e junta de novo ao desligar. */
export function demoSplit(on) {
  editCompany((c) => {
    if (!on) return { invoices: c.junta ? [...c.invoices.filter((f) => f.parte !== c.junta.id), c.junta].sort((a, b) => b.month - a.month) : c.invoices, junta: null };
    const f = c.invoices.find((x) => x.status !== "Paga");
    if (!f) return {};
    const sum = (list, k) => Math.round(list.reduce((t, i) => t + i[k], 0) * 100) / 100;
    const parts = [...new Set(f.items.map((i) => i.unit))].map((unidade) => {
      const items = f.items.filter((i) => i.unit === unidade);
      return { ...f, id: `${f.id}-${unidade}`, parte: f.id, unidade, items, missions: items.length, hours: sum(items, "hours"), total: sum(items, "pay"), cobranca: null };
    });
    return { invoices: c.invoices.flatMap((x) => (x.id === f.id ? parts : [x])), junta: f };
  });
}
/** Uma recarga em Pix que venceu ontem e outra em boleto à espera do pagamento. */
export function demoTopUps(on) {
  const [a, b = a] = companyStore.get().unidades;
  if (!a) return;
  const old = new Date(Date.now() - DAY).toISOString();
  editCompany(() => ({ recargas: on ? [{ ...charge("boleto", 500, "SALDO", "", { unit: a.id }), id: "demo-boleto" }, { ...charge("pix", 200, "SALDO", "", { unit: b.id }), id: "demo-pix", criadaEm: old, venceEm: old }] : [] }));
}
export function demoLate(on) {
  const f = firstOpen();
  if (f) editBill(f.id, () => ({ vencimento: on ? addDays(today(), -(INFORMED_DAYS + 1)) : undefined }));
}
