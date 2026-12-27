/**
 * O formato que as telas leem, sem nenhum dado. Duas utilidades: a tela tem o que ler antes de a base chegar,
 * e o que a API mandar nulo, faltando ou no tipo errado vira o valor neutro, em vez de derrubar a tela.
 */
import { payoutOf } from "@/lib/advance";
import { PAYOUT_DAY } from "@/lib/rules";

const today = () => new Date().toLocaleDateString("sv-SE");
const PONTUACAO = { value: 0, isNew: true, parts: [] };
const forms = {
  autonomo: () => ({ worker: { name: "", rating: 0, done: 0, trainings: [] }, missions: [], events: [], holds: [], paid: [], next: { date: "", items: [] }, advances: [], cancels: [], pause: null, numeros: { avaliacoes: 0, cincoEstrelas: 0, funcoesFeitas: 0, pixRecebidos: 0, totalRecebido: 0, faltas: 0, pontuacao: PONTUACAO, seals: {} }, settings: {} }),
  empresa: () => ({ company: { name: "", units: [], managers: [], favorites: [], blocked: [], wallet: {}, moves: [], invoices: [] }, missions: [], events: [], numeros: {}, settings: {} }),
  admin: () => ({ settings: {} }),
};
export const kind = (v) => (Array.isArray(v) ? "lista" : v === null || v === undefined ? "" : typeof v);
/** Cada campo de `form`: o de `data`, se for do mesmo tipo. Objeto com campos é conferido por dentro. O que `form` não conhece passa como veio. */
export function fit(form, data) {
  if (kind(data) !== "object") return form;
  const out = { ...data };
  for (const [k, base] of Object.entries(form)) {
    const v = data[k];
    if (kind(base) === "") { if (v === undefined) out[k] = base; } // null diz que o campo aceita null
    else if (kind(v) !== kind(base) || (typeof v === "number" && !Number.isFinite(v))) out[k] = base;
    else if (kind(base) === "object" && Object.keys(base).length) out[k] = fit(base, v);
    else if (Array.isArray(v) && v.some((x) => x === null || x === undefined)) out[k] = v.filter((x) => x !== null && x !== undefined);
  }
  return out;
}
/** Missão com o que todo cartão lê. Função que o aplicativo ainda não conhece não pode sumir nem quebrar: quem mostra é `role`, em lib/missions.js. */
const MISSION = { id: "", role: "", company: "", place: "", unit: "", date: "", start: 0, hours: 0, seats: 0, rate: 0, notes: "", people: [], address: "", needs: null, perks: [], bonus: 0 };
const PERSON = { id: "", name: "", status: "", hoursOk: false, rating: 0 };
const mission = (m) => { const x = fit(MISSION, m); return { ...x, role: x.role || "outra", people: x.people.map((p) => fit(PERSON, p)) }; };
const whole = (m) => kind(m) === "object" && !!m.id && /^\d{4}-\d\d-\d\d$/.test(m.date);
/* O que está dentro das outras listas. Dinheiro nunca some por falta de um campo: o item sem data fica com a do repasse dele. */
const DAY = /^\d{4}-\d\d-\d\d/;
const SPOT = ["due", "repasse", "until", "ate", "paidOn"]; // datas que podem faltar: estragada é como se não viesse
const dated = (o) => { const x = { ...o }; for (const k of SPOT) if (k in x && (x[k] !== null || k === "due") && !DAY.test(x[k])) delete x[k]; return x; };
const ITEM = { id: "", key: "", mission: "", role: "", place: "", date: "", pay: 0, hours: 0 };
const PAYOUT = { id: "", date: "", items: [], total: 0, fee: 0 };
const LISTS = {
  holds: { id: "", role: "", place: "", date: "", value: 0, stage: "analise", reason: "", on: "" },
  events: { id: "", to: "", kind: "", title: "", text: "", at: "" }, cancels: { id: "", at: "" },
};
const MINE = {
  gastos: { id: "", tipo: "", valor: 0, data: "", nota: "" }, contestados: { id: "", itens: [], motivo: "", texto: "", data: "" },
  notasContestadas: { motivo: "", texto: "", data: "", situacao: "", resposta: "" },
  chamados: { id: "", tipo: "", assunto: "", texto: "", onde: "", data: "", situacao: "", conversa: [] }, pedidos: { id: "", tipo: "", assunto: "", texto: "", onde: "", data: "", situacao: "", conversa: [] },
};
/* O que só a empresa tem em settings e em company. */
const UNIT = { id: "", nome: "", cep: "", endereco: "", chegada: "" };
const SHOP = {
  gestores: { id: "", nome: "", email: "", papel: "", unidade: "" }, unidades: UNIT, unidadesAntigas: { id: "", nome: "" },
  modelos: { id: "", seal: "", unit: "", roleId: "", start: 0, hours: 0, seats: 1, bonus: 0, notes: "", perks: [], trainings: [] },
  contestadas: { id: "", bill: "", item: {}, motivo: "", texto: "", data: "", situacao: "", resposta: "" },
};
const BILL_ITEM = { id: "", date: "", role: "", unit: "", people: 0, hours: 0, pay: 0, mission: "", text: "" };
const PURSE = {
  units: UNIT, managers: SHOP.gestores, moves: { id: "", unit: "", kind: "", value: 0, by: "", at: "", text: "" },
  recargas: { id: "", valor: 0, situacao: "", fase: "", unit: "", criadaEm: "", venceEm: "", por: "", motivo: "", codigo: "", qr: "" },
  invoices: { id: "", key: "", name: "", missions: 0, hours: 0, total: 0, taxa: 0, items: [], status: "", state: "", vencimento: "", left: 0 },
};
const TEXTS = { quem: "", nome: "", razao: "", cnpj: "", telefone: "", email: "", segmento: "", sobre: "", desde: "", conta: "", contaMotivo: "", foto: "", emailFatura: "", pagamento: "", pedido: "", limite: "", modo: "", unidades: [], unidadesAntigas: [], gestores: [], modelos: [], contestadas: [], documentos: {}, enviados: [], trocados: {}, recusados: {} };
const objects = (l) => l.filter((x) => kind(x) === "object");
const items = (l, date) => objects(l).map((x) => { const i = dated(fit(ITEM, x)); return { ...i, role: i.role || "outra", id: i.id || i.key, key: i.key || i.id, date: DAY.test(i.date) ? i.date : date }; });
const payout = (p) => { const x = dated(fit(PAYOUT, p)); return { ...x, items: items(x.items, x.date) }; };
const each = (data, forms) => Object.fromEntries(Object.entries(forms).filter(([k]) => Array.isArray(data[k])).map(([k, f]) => [k, objects(data[k]).map((x) => fit(f, x))]));
function mine(settings) {
  const s = { ...settings, ...each(settings, MINE) };
  if (s.contestados) s.contestados = s.contestados.map((c) => ({ ...c, itens: objects(c.itens).length ? items(c.itens, c.data) : c.itens, ...("item" in c && { item: kind(c.item) === "object" ? items([c.item], c.data)[0] : c.item ?? "" }) }));
  if (Array.isArray(s.termos?.mudancas)) s.termos = { ...s.termos, mudancas: s.termos.mudancas.filter(Array.isArray) };
  return s;
}
const ROLES = ["dono", "gerente", "financeiro"];
function shop(settings, name) {
  if (!settings || !Object.keys(settings).length) return settings;
  // Só o que veio: quem não cuida do dinheiro não recebe limite nem fatura, e a tela sabe disso pela falta.
  const texts = Object.fromEntries(Object.entries(TEXTS).filter(([k]) => k in settings || ["nome", "unidades", "gestores"].includes(k)));
  const s = fit(texts, settings), lists = each(s, SHOP);
  if (lists.gestores) lists.gestores = lists.gestores.map((g) => (ROLES.includes(g.papel) ? g : { ...g, papel: "outro" }));
  if (lists.contestadas) lists.contestadas = lists.contestadas.map((c) => { const i = fit(BILL_ITEM, c.item); return { ...c, item: { ...i, role: i.role || "outra", date: DAY.test(i.date) ? i.date : DAY.test(c.data) ? c.data : today() } }; });
  return { ...s, ...lists, nome: s.nome || name || "Sua empresa" };
}
const purse = (c) => { const x = { ...c, ...each(c, PURSE) }; if ("recargas" in x && !Array.isArray(x.recargas)) x.recargas = []; if (x.invoices) x.invoices = x.invoices.map((f) => ({ ...f, items: objects(f.items).map((i) => fit(BILL_ITEM, i)) })); return x; };
/** O dia do próximo Pix. Se não vier, é o do primeiro valor, ou o que a regra manda contar de hoje. */
const payDate = (next) => (DAY.test(next.date) ? next.date : objects(next.items).map((i) => i.due).find((d) => DAY.test(d)) ?? payoutOf(today(), PAYOUT_DAY));
/** O que só o autônomo tem: ganhos, pausa e pontuação. Suspensão sem missão continua valendo: a pessoa não pode achar que está liberada. */
const work = (s) => ({
  ...(s.paid && { paid: objects(s.paid).map(payout).filter((p) => DAY.test(p.date)) }), ...(s.advances && { advances: objects(s.advances).map(payout).filter((p) => DAY.test(p.date)) }),
  ...(s.next && { next: { ...s.next, date: payDate(s.next), items: items(s.next.items, payDate(s.next)), ...("later" in s.next && { later: Array.isArray(s.next.later) ? objects(s.next.later) : [] }) } }),
  ...("pause" in s && { pause: kind(s.pause) === "object" && DAY.test(s.pause.endsAt) ? { ...s.pause, hours: s.pause.hours > 0 ? Number(s.pause.hours) : undefined, mission: s.pause.mission ?? "", until: s.pause.until || s.pause.endsAt.slice(0, 10) } : null }),
  ...(s.numeros?.pontuacao && { numeros: { ...s.numeros, pontuacao: { ...s.numeros.pontuacao, parts: objects(s.numeros.pontuacao.parts).map((p) => fit({ id: "", name: "", text: "", got: 0, max: 0 }, p)) } } }),
});
/** As duas áreas leem o mesmo retrato: o que é da outra vem vazio. */
export function shape(area, data) {
  const s = fit(forms[area](), data);
  // Parte nula é como parte que não veio. Só a pausa pode ser nula de verdade: a pessoa está liberada.
  for (const k of Object.keys(s)) if (s[k] === null && k !== "pause") delete s[k];
  if ("day" in s && !DAY.test(s.day)) delete s.day;
  return { ...forms.empresa(), ...forms.autonomo(), day: today(), ...s, ...(s.missions && { missions: s.missions.filter(whole).map(mission) }), ...each(s, LISTS), ...(area === "autonomo" && work(s)), ...(area === "empresa" && { company: purse(s.company) }), settings: mine(area === "empresa" ? shop(s.settings, s.company?.name) : s.settings) };
}
export const empty = (area) => shape(area, {});
