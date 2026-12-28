/**
 * O dinheiro da empresa que depende do banco ou da nossa equipe: códigos para pagar, recargas,
 * contestações e o encerramento. Os dados têm o formato da API; ligar a API muda só este arquivo.
 *
 * recarga: { ...cobrança, motivo, recebido, conferidaEm, comprovante, pix }. Só a nossa equipe põe o saldo: veja lib/topup.js
 * cobrança: { id, metodo, codigo, valor, venceEm, situacao, criadaEm, por, informadaEm, informadaPor, daEquipe, pix, bill | unit }. daEquipe: sem banco, a empresa paga na chave do Ponto União e a equipe confere
 */
import { INFORMED_DAYS, billable, isLive, isWaiting } from "@/lib/bills";
import { BILLING, PIX_HOURS, SLIP_DAYS } from "@/lib/rules";
import { isChecking, needsProof, phaseOf, topUpRule } from "@/lib/topup";
import { FREE, freesNow } from "@/lib/blocked";
import { closingOf } from "@/lib/closing";
import { actor, ownMissions, prepaid } from "@/lib/company";
import { addDays, parse, today } from "@/lib/missions";
import { earned } from "@/lib/worker";
import { link } from "@/services/live/ligar";
import { editCompany, getSnapshot, payBill as settleBill, topUp } from "@/services/missions";
import { companyStore } from "@/services/settings";
import { rulesNow } from "@/services/rules";

const HOUR = 36e5;
const WAYS = { pix: "Pix", boleto: "Boleto" };
const refuse = (code, message, status = 409) => Object.assign(new Error(message), { code, status });
const off = () => refuse("conta-desativada", "A conta da empresa está desativada.", 403);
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
async function chargeBillNow(id, way, { due, name }) {
  const f = billOf(id);
  if (f.status === "Paga") throw refuse("ja-paga", "Esta fatura já foi paga.");
  if (isWaiting(f.cobranca)) throw refuse("pagamento-informado", `${f.cobranca.informadaPor} informou que já pagou esta fatura. Espere o banco confirmar.`);
  if (isLive(f.cobranca) && f.cobranca.metodo === way && f.cobranca.valor === f.total) return f.cobranca;
  const made = charge(way, f.total, name, due, { bill: id });
  editBill(id, () => ({ cobranca: made }));
  return made;
}
/** Demonstração: o banco avisa que o pagamento caiu. */
async function payBillNow(id, way) {
  if (billOf(id).status === "Paga") throw refuse("ja-paga", "Esta fatura já foi paga.");
  settleBill(id, WAYS[way]);
}
/** "Já paguei o boleto": não dá baixa, só avisa os outros gestores. on false desfaz. */
async function informPaidNow(made, on) {
  const change = on ? { informadaEm: now(), informadaPor: me() } : { informadaEm: null, informadaPor: "" };
  if (billOf(made.bill).status === "Paga") throw refuse("ja-paga", "Este pagamento já foi confirmado.");
  editBill(made.bill, (f) => ({ cobranca: { ...f.cobranca, ...change } }));
}

/* Recarga: a empresa pede e avisa que pagou; a nossa equipe confere e só então o saldo sobe. */
const topUpBy = (id) => topUpsOf(getSnapshot().company).find((r) => r.id === id);
const editTopUp = (id, change) => editCompany((c) => ({ recargas: topUpsOf(c).map((r) => (r.id === id ? { ...r, ...change } : r)) }));
/** O pedido que ainda aceita mudança. */
function openTopUp(id) {
  const r = topUpBy(id);
  if (!r || r.situacao === "paga") throw refuse("ja-paga", "Esta recarga já foi confirmada.");
  if (r.situacao === "cancelada") throw refuse("recarga-cancelada", "Esta recarga foi cancelada. Peça outra.");
  return r;
}
const newTopUp = (unit, value, extra) => {
  const { version, values } = rulesNow();
  const { min, days, proof, payTo } = topUpRule(values);
  return { ...charge("pix", value, "", "", { unit }), id: `r${Date.now()}`, codigo: "", venceEm: new Date(Date.now() + days * 24 * HOUR).toISOString(), motivo: "", recebido: null, conferidaEm: null, comprovante: null, automatica: false, pedeComprovante: proof, pix: payTo, minimo: min, ruleVersion: version, ...extra };
};
/** Pedir de novo o mesmo valor para a mesma unidade continua o pedido que está em aberto. */
async function chargeTopUpNow(unit, value) {
  if (companyStore.get().conta === "desativada") throw off();
  if (companyStore.get().encerramentoPedidoEm) throw refuse("empresa-encerrando", "A empresa está sendo encerrada, então não dá para pôr saldo.", 422);
  const { min, max } = topUpRule(rulesNow().values);
  if (value < min || value > max) throw refuse("regra-mudou", `As regras mudaram. Agora a recarga vai de R$ ${min.toLocaleString("pt-BR")} a R$ ${max.toLocaleString("pt-BR")}.`);
  const live = topUpsOf(getSnapshot().company).find((r) => r.unit === unit && r.valor === value && r.por === me() && phaseOf(r) === "aguardando");
  if (live) return live;
  const made = newTopUp(unit, value);
  editCompany((c) => ({ recargas: [made, ...topUpsOf(c)] }));
  return made;
}
/** "Já paguei". Vale também depois do prazo, ou de uma recusa. on false desfaz. */
async function informTopUpNow(id, on) {
  if (needsProof(openTopUp(id)) && on) throw refuse("falta-comprovante", "Anexe o comprovante do Pix antes de avisar que pagou.", 422);
  editTopUp(id, on ? { situacao: "aberta", motivo: "", informadaEm: now(), informadaPor: me() } : { informadaEm: null, informadaPor: "" });
}
async function cancelTopUpNow(id) {
  if (isChecking(openTopUp(id))) throw refuse("em-conferencia", "Você disse que já pagou esta recarga. Espere a conferência.");
  editTopUp(id, { situacao: "cancelada" });
}
/** O arquivo fica com a nossa equipe; a demonstração guarda só o nome e o tamanho. */
async function attachProofNow(id, { name, size }) { openTopUp(id); editTopUp(id, { comprovante: { name, size } }); }

/* O lado da equipe. O painel usa estas mesmas funções. */
export async function confirmTopUp(id, received) {
  const r = topUpBy(id);
  if (!r) throw refuse("nao-existe", "Não encontramos esta recarga.", 404);
  if (r.situacao === "paga") return; // confirmar duas vezes não dobra o saldo
  editTopUp(id, { situacao: "paga", motivo: "", recebido: received ?? r.valor, conferidaEm: now() });
  await topUp(r.unit, received ?? r.valor, "Pix", r.por);
}
export async function refuseTopUp(id, motivo) { openTopUp(id); editTopUp(id, { situacao: "recusada", motivo, conferidaEm: now() }); }
/** Saldo posto direto, sem pedido da empresa. Corrigir é outro lançamento, com valor negativo e motivo. */
export async function addBalance(unit, value, motivo) {
  await topUp(unit, value, value > 0 ? "Saldo adicionado" : "Correção de saldo", "Ponto União", value > 0 ? "recarga" : "ajuste");
  editCompany((c) => ({ moves: c.moves.map((v, i) => (i ? v : { ...v, detail: motivo })) }));
}

/** A empresa aponta uma cobrança errada. */
async function contestNow({ bill, item, motivo, texto }) {
  const { contestadas } = companyStore.get();
  if (contestadas.some((c) => c.item.id === item.id)) throw refuse("ja-contestada", "Esta missão já foi contestada.");
  companyStore.save({ contestadas: [{ id: `d${Date.now()}`, bill, item, motivo, texto, data: today(), situacao: "analise", resposta: "", credito: null }, ...contestadas] });
}
async function withdrawContestNow(id) {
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
  if (billOf(c.bill)?.status !== "Paga") {
    editBill(c.bill, (f) => {
      const total = Math.round((f.total - credito) * 100) / 100;
      used();
      return { total, cobranca: null, items: [...f.items, { ...c.item, id: c.id, people: 0, hours: 0, pay: -credito, text: "Crédito de contestação" }], ...(!total && { status: "Paga", paidOn: today(), method: "Crédito" }) };
    });
    // O crédito que zera a última vencida solta a dívida, como o pagamento. O bloqueio da equipe, não.
    const { company, day } = getSnapshot();
    if (freesNow(company.invoices, companyStore.get(), day)) companyStore.save(FREE);
  } else if (prepaid(s)) { used(); topUp(c.item.unit, credito, "Contestação aceita", "", "estorno"); }
}

/** A última fatura: tudo o que já foi confirmado e ainda não entrou em nenhuma. */
function closeLastBill() {
  if (!BILLING) return;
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
async function requestCloseNow() {
  const look = () => closingOf(getSnapshot(), companyStore.get());
  if (companyStore.get().encerramentoPedidoEm) throw refuse("ja-pedido", "O encerramento já foi pedido.");
  const { podePedir, impede } = look();
  if (!podePedir) throw refuse("empresa-com-pendencia", impede.map((p) => p.texto).join(" "), 422);
  companyStore.save({ encerramentoPedidoEm: now() });
  // A recarga que alguém já pagou fica: o encerramento espera a conferência.
  editCompany((c) => ({ recargas: topUpsOf(c).map((r) => (phaseOf(r) === "aguardando" ? { ...r, situacao: "cancelada" } : r)) }));
  closeLastBill();
  const left = look();
  return left.pendencias.length ? left : { ...left, situacao: "encerrada" };
}
async function giveUpCloseNow() {
  if (!companyStore.get().encerramentoPedidoEm) throw refuse("sem-pedido", "O encerramento não foi pedido.", 422);
  companyStore.save({ encerramentoPedidoEm: "" });
}

/** Demonstração: o suporte devolve o saldo e os créditos. Sem mais nada a acertar, a empresa fica encerrada. */
async function finishCloseNow() {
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
/** Uma recarga em cada situação, para ver todas. */
export function demoTopUps(on) {
  const [a, b = a] = companyStore.get().unidades;
  if (!a) return;
  const ago = (days) => new Date(Date.now() - days * DAY).toISOString();
  const said = { informadaEm: ago(1), informadaPor: "Rui Tavares" };
  const make = (id, unit, value, extra) => newTopUp(unit.id, value, { id: `demo-${id}`, criadaEm: ago(2), ...extra });
  editCompany((c) => ({ recargas: [...(on ? [
    make("aguardando", a, 500), make("conferencia", b, 1000, { ...said, comprovante: { name: "comprovante.pdf", size: 84000 } }),
    make("recusada", a, 200, { ...said, situacao: "recusada", conferidaEm: ago(0.5), motivo: "O pagamento não apareceu na nossa conta." }),
    make("diferente", b, 500, { ...said, situacao: "paga", recebido: 480, conferidaEm: ago(1) }), make("confirmada", a, 1000, { ...said, situacao: "paga", recebido: 1000, conferidaEm: ago(1) }),
    make("vencida", a, 300, { criadaEm: ago(5), venceEm: ago(2) }), make("cancelada", b, 250, { situacao: "cancelada" }),
  ] : []), ...topUpsOf(c).filter((r) => !r.id.startsWith("demo-"))] }));
}
/** A equipe responde. Sem id, a mais recente que está em conferência. */
export function answerTopUp(how, id) {
  const r = topUpsOf(getSnapshot().company).find((x) => isChecking(x) && (!id || x.id === id));
  if (!r) return;
  if (how === "recusada") refuseTopUp(r.id, "O pagamento não apareceu na nossa conta."); else confirmTopUp(r.id, how === "diferente" ? Math.max(1, r.valor - 20) : undefined);
}
export function demoLate(on) {
  const f = firstOpen();
  if (f) editBill(f.id, () => ({ vencimento: on ? addDays(today(), -(INFORMED_DAYS + 1)) : undefined }));
}

/* Com a API ligada, cada uma vai para o endereço dela: services/live/acoes/empresa.js. */
export const chargeBill = link("chargeBill", chargeBillNow);
export const payBill = link("payBill", payBillNow);
export const informPaid = link("informPaid", informPaidNow);
export const chargeTopUp = link("chargeTopUp", chargeTopUpNow);
export const informTopUp = link("informTopUp", informTopUpNow);
export const cancelTopUp = link("cancelTopUp", cancelTopUpNow);
export const attachProof = link("attachProof", attachProofNow);
export const contest = link("contest", contestNow);
export const withdrawContest = link("withdrawContest", withdrawContestNow);
export const requestClose = link("requestClose", requestCloseNow);
export const giveUpClose = link("giveUpClose", giveUpCloseNow);
export const finishClose = link("finishClose", finishCloseNow);
