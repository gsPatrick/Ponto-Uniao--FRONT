/** Área da empresa: missões, equipe da missão, pessoas, conta, unidades, gestores, saldo e faturas. Frente 3. Formato em ./index.js. */
import { clock, nowAt, today, workedHours } from "@/lib/missions";
import { getQueue } from "@/lib/outbox";
import { baseNow, refresh } from "@/services/live/base";
import { sendTo } from "@/services/live/enviar";
import { complete, inviteOf, longScreens, PERSON, personOf, REVIEWS } from "@/services/live/empresa-retrato";

const AREA = "empresa", nothing = () => undefined;
const cents = (v) => Math.round(v * 100) / 100;
const M = "/empresa/missoes", at = (id, who, end = "") => `${M}/${id}/pessoas/${who}${end}`;
const manager = (id, end = "") => `/empresa/gestores/${id}${end}`;
/** Troca só uma pessoa naquela missão. */
const edit = (s, id, who, change) => ({ ...s, missions: s.missions.map((m) => (m.id === id ? { ...m, people: m.people.map((p) => (p.id === who ? { ...p, ...change(m, p) } : p)) } : m)) });
/**
 * Sem internet, a mudança já aparece; com internet, a tela espera a resposta, e o motivo da recusa tem onde ficar.
 * Depois que sai da fila, ela segue na tela até a leitura nova chegar.
 */
const shown = new Set();
const waits = (name, args) => { const key = `${name} ${JSON.stringify(args)}`; if (getQueue().some((i) => i.name === name && JSON.stringify(i.args) === JSON.stringify(args))) shown.add(key); return shown.has(key); };
const queued = (name, send, now) => ({ send, now: (s, ...args) => (waits(name, args) ? now(s, ...args) : s), back: (r, ...args) => { shown.delete(`${name} ${JSON.stringify(args)}`); } });
const person = (name, method, end, body, change) => queued(name, (id, who, ...args) => [method, at(id, who, end), body?.(...args)], (s, id, who, ...args) => edit(s, id, who, (m, p) => change(m, p, ...args)));
const paid = (m, p) => ({ status: "finalizada", hoursOk: true, value: cents(workedHours(m, p) * m.rate) });
const span = (from, to, outDay) => ({ ...(from && { from }), to, ...(outDay && { outDay }) });

/**
 * Liga e desliga. A tela só manda o id: quem diz como está agora é a API, um toque por vez.
 * Sem resposta, a repetição mantém o lado já escolhido: perguntar de novo desfaria o que ela pode ter feito.
 */
const lines = {}, chosen = new Map();
const flips = (name, list, field, path) => ({
  run: (call, who) => {
    const key = `${name} ${who}`, work = async () => {
      if (!chosen.has(key)) chosen.set(key, (await call("GET", `/empresa/pessoas/${who}`))?.[field] ? "DELETE" : "PUT");
      try { await call(chosen.get(key), `${path}/${who}`); chosen.delete(key); } catch (e) { if (e.status && e.status < 500) chosen.delete(key); throw e; }
    };
    return (lines[key] = (lines[key] ?? Promise.resolve()).catch(() => {}).then(work));
  },
  now: (s, who) => (waits(name, [who]) ? { ...s, company: { ...s.company, [list]: s.company[list].includes(who) ? s.company[list].filter((x) => x !== who) : [...s.company[list], who] } } : s),
  back: (r, who) => { shown.delete(`${name} ${JSON.stringify([who])}`); },
});

const unitOf = ({ nome, cep, endereco, chegada }) => ({ nome, cep: cep ?? "", endereco, chegada: chegada ?? "" });
const wallet = (id, end = "") => `/empresa/saldo/recargas/${id}${end}`;
const paper = (left) => ({ ...left, pendencias: left?.pendencias ?? [] });

export default {
  /* Missões */
  publish: {
    // Só o que a pessoa escolheu: autor e endereço quem põe é a API. O valor da hora vai se ela mexeu nele.
    send: ({ roleId, unit, days, start, hours, seats, notes, needs, perks, bonus, rate, total, ruleVersion }) => ["POST", M, { roleId, unit, days, start, hours, seats, notes, needs, perks, bonus, ...(rate && { rate }), total, ...(ruleVersion && { ruleVersion }) }],
    back: (r) => r?.ids ?? [],
  },
  editDetails: { send: (id, { seats, notes }) => ["PATCH", `${M}/${id}`, { seats, notes }], back: nothing },
  cancelMission: { send: (id, motivo = "") => ["DELETE", `${M}/${id}`, { motivo }], back: nothing },
  /* Equipe da missão */
  confirmHours: person("confirmHours", "POST", "/horas/confirmar", null, paid),
  fillHours: person("fillHours", "POST", "/horas/informar", span, () => ({ status: "finalizada", hoursOk: true, byStore: true })),
  proposeHours: person("proposeHours", "POST", "/horas/propor", (from, to, text = "", outDay) => ({ ...span(from, to, outDay), text }), (m, p, from, to, text = "") => ({
    status: "analise", issue: { kind: "horario", reason: "loja", hours: workedHours(m, p), ...p.issue, from: p.issue?.from ?? clock(p.in ?? m.start), to: p.issue?.to ?? clock(p.out ?? m.start + m.hours), text, on: today(), stage: "outro", offer: { hours: workedHours(m, p), to } } })),
  // A tela manda o horário antes da pessoa: storeDisagrees(missão, até, pessoa, dia).
  storeDisagrees: queued("storeDisagrees", (id, to, who, outDay) => ["POST", at(id, who, "/horas/propor"), { ...span("", to, outDay), text: "" }],
    (s, id, to, who, outDay) => edit(s, id, who, (m, p) => ({ issue: { ...p.issue, stage: "outro", offer: { hours: p.issue?.hours ?? 0, to, ...(outDay && { outDay }) } } }))),
  settleIssue: person("settleIssue", "POST", "/horarios/aceitar", null, (m, p) => ({ status: "finalizada", hoursOk: true, value: cents((p.issue?.hours ?? 0) * m.rate) })),
  markAbsent: person("markAbsent", "POST", "/falta", null, (m, p) => ({ status: "falta", was: p.status, absentAt: new Date().toISOString() })),
  undoAbsent: person("undoAbsent", "DELETE", "/falta", null, (m, p) => ({ status: p.was || "confirmada", absentAt: null, undoUntil: null })),
  letIn: person("letIn", "POST", "/entrada", null, (m) => ({ status: "presente", in: nowAt(m), byStore: true })),
  letOut: person("letOut", "POST", "/saida", null, (m) => ({ status: "finalizada", out: nowAt(m), byStore: true })),
  offerExtra: person("offerExtra", "POST", "/extra", (hours) => ({ hours }), (m, p, hours) => ({ extra: { hours, stage: "pedida" } })),
  answerDenied: person("answerDenied", "POST", "/negada/resposta", (ok) => ({ ok }), (m, p, ok) => ({ denied: { ...p.denied, stage: ok ? "certa" : "revisao" } })),
  ratePerson: person("ratePerson", "POST", "/avaliacao", (stars, text = "") => ({ stars, text }), (m, p, stars, text = "") => ({ rating: stars, ratingText: text })),
  /* Pessoas */
  toggleFavorite: flips("toggleFavorite", "favorites", "favorite", "/empresa/favoritos"),
  toggleBlock: flips("toggleBlock", "blocked", "blocked", "/empresa/bloqueados"),
  /* Conta */
  saveUnit: { send: (u) => [u.id ? "PATCH" : "POST", `/empresa/unidades${u.id ? `/${u.id}` : ""}`, unitOf(u)], back: nothing },
  removeUnit: { send: (id) => ["DELETE", `/empresa/unidades/${id}`], back: nothing },
  inviteManager: { send: ({ nome, email, papel, unidade }) => ["POST", "/empresa/gestores", { nome, email, papel, unidade }], back: (r) => r },
  resendInvite: { send: (id) => ["POST", manager(id, "/convite")], back: (r) => r },
  /** O e-mail de quem já entrou é só dela: vai apenas no convite pendente. `novo`: há outro endereço para mandar. */
  saveManager: { send: ({ id, nome, email, papel, unidade, convite }) => ["PATCH", manager(id), { nome, ...(convite && { email }), papel, unidade }], back: ({ link, ...g }) => ({ ...g, ...(link && { novo: true }) }) },
  removeManager: { send: (id, wasInvite, senha) => ["DELETE", manager(id), senha ? { senha } : {}], back: nothing },
  /** A sessão acaba com a saída: ler de novo mostraria "Entre de novo" por cima da despedida. */
  leaveCompany: { refresh: false, parts: () => true, run: (call, senha) => call("DELETE", manager(baseNow(AREA).settings.quem), { senha }), back: nothing },
  savePayMode: { send: (modo) => ["PATCH", "/empresa/cobranca", { modo }], back: nothing },
  requestClose: { refresh: false, parts: (left) => left.situacao === "encerrada", run: async (call, senha) => {
    const left = paper(await call("POST", "/empresa/encerramento", { senha, confirmacao: "ENCERRAR" }));
    if (left.situacao !== "encerrada") await refresh(AREA); // encerrada, a sessão já acabou
    return left;
  } },
  giveUpClose: { send: () => ["DELETE", "/empresa/encerramento"], back: nothing },
  /* Dinheiro */
  chargeBill: { send: (id, metodo) => ["POST", `/empresa/faturas/${id}/cobranca`, { metodo }] },
  informPaid: { send: ({ id }, on) => [on ? "PUT" : "DELETE", `/empresa/cobrancas/${id}/informada`], back: nothing },
  chargeTopUp: { send: (unit, value) => ["POST", "/empresa/saldo/recargas", { unit, value, method: "pix" }] },
  informTopUp: { send: (id, on) => [on ? "PUT" : "DELETE", wallet(id, "/informada")], back: nothing },
  cancelTopUp: { send: (id) => ["DELETE", wallet(id)], back: nothing },
  attachProof: { run: async (call, id, file) => { await sendTo(AREA, ["POST", wallet(id, "/comprovante")], file); } },
  contest: { send: ({ bill, item, motivo, texto = "" }) => ["POST", "/empresa/contestacoes", { bill, item: item.id, motivo, texto }], back: nothing },
  withdrawContest: { send: (id) => ["DELETE", `/empresa/contestacoes/${id}`], back: nothing },
};

const cropOf = ({ x, y, z, r }) => ({ x, y, z, r });
/** A API guarda a foto inteira e o corte; a tela já mostra o recorte. */
async function logo(call, patch, before) {
  if (patch.foto === "") return call("DELETE", "/empresa/foto");
  const crop = cropOf(patch.fotoCorte ?? before.fotoCorte);
  if (!patch.fotoBase || patch.fotoBase.src === before.fotoBase?.src) return call("PATCH", "/empresa/foto", crop);
  return call("PUT", `/empresa/foto?${new URLSearchParams(crop)}`, await (await fetch(patch.fotoBase.src)).blob());
}
/** A tela guarda a lista inteira; a API recebe só o modelo que entrou ou saiu. */
async function models(call, { modelos: now }, { modelos: before }) {
  for (const { id, seen, pay, rate, ...m } of now.filter((x) => !before.some((o) => o.id === x.id))) await call("POST", "/empresa/modelos", { ...m, ...(rate && { rate }) });
  for (const { id } of before.filter((x) => !now.some((o) => o.id === x.id))) await call("DELETE", `/empresa/modelos/${id}`);
}
export const fields = [
  { area: AREA, of: ["nome", "segmento", "telefone", "email", "sobre"], send: (patch) => ["PATCH", "/empresa", patch] },
  { area: AREA, of: ["emailFatura", "pagamento", "pedido", "limite", "separar", "autoHoras"], send: (patch) => ["PATCH", "/empresa/cobranca", patch] },
  { area: AREA, of: ["foto", "fotoBase", "fotoCorte"], run: logo },
  { area: AREA, of: ["modelos"], run: models },
];
export const reads = { companyReviews: REVIEWS, personCard: personOf(PERSON), inviteOf };
export const more = { empresa: complete };
export const screens = longScreens;
