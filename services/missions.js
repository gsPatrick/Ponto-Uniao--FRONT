/**
 * Missões, ganhos e faturas. Na demonstração, tudo fica neste aparelho
 * (localStorage) com dados de exemplo. As áreas do autônomo e da empresa
 * leem o mesmo lugar: o que uma faz aparece na outra, mesmo em outra aba.
 *
 * Com a API, o retrato vem de services/live/base.js, e cada ação exportada com
 * `link` segue o que está em services/live/acoes/. As telas não sabem a diferença.
 */
import { configNow } from "@/services/config";
import { addDays, agreed, clock, dayShort, hourText, hoursUntil, iso, monthKey, nowAt, overlaps, parse, pay, role, ROLES, shortDate, time, toHours, today, workedHours } from "@/lib/missions";
import { FIRST_RULES } from "@/lib/rules";
import { needsShirt, noShirtToBook, notOpenYet, rowLimit, sameTerms, termOf, termsOf } from "@/lib/booking";
import { classAt, saysClass } from "@/lib/classes";
import { keepLesson } from "@/lib/lessonsKept";
import { APP_PART, local, wayOf } from "@/lib/training";
import { readReport, withDay } from "@/lib/relato";
import { feeOf, withFee } from "@/lib/fee";
import { LIVE } from "@/lib/api";
import { queued } from "@/lib/outbox";
import { CHECKING_SAYS, proxyStop } from "@/lib/blocked";
import { payoutOf, quoteAdvance } from "@/lib/advance";
import { clashOf, earnings, qualifies, reviewOf } from "@/lib/worker";
import { rateOf } from "@/lib/rate";
import { baseNow, onBase, redraw } from "@/services/live/base";
import { link, linkRead } from "@/services/live/ligar";
import { needPart } from "@/services/parts";
import { onSample, sampleOn } from "@/services/sample";
import { onRules, rulesFor, rulesNow, rulesOf } from "@/services/rules";
import { companyStore, workerStore } from "@/services/settings";

const KEY = "ponto.demo";
const VERSION = 4;
export const ME = "voce";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const NAMES = ["Paulo Reis", "Lia Souza", "Caio Martins", "Rute Lima", "Davi Rocha", "Nina Prado", "Igor Melo", "Bia Campos", "Leo Farias", "Ana Dias", "Teo Ramos", "Gil Castro"];
const person = (i, status, extra) => ({ id: `p${i}`, name: NAMES[i % NAMES.length], status, hoursOk: false, rating: 0, ...extra });
const ADDRESS = { Centro: "Rua Exemplo, 100, Centro", "Vila Nova": "Avenida Exemplo, 500, Vila Nova", "Empório Exemplo": "Rua Modelo, 45, Jardim Exemplo", "Padaria Exemplo": "Praça Exemplo, 8, Centro" };
const code = () => String(Math.floor(100000 + Math.random() * 900000));

const JOBS = ["caixa", "reposicao", "limpeza", "estoque", "pedidos", "hortifruti"];
/** Fatura de exemplo de um mês passado. O total é a soma das missões, então toda conta fecha. */
function invoice(back, n, paid) {
  const month = monthKey(today(), back);
  const items = Array.from({ length: n }, (_, i) => {
    const [roleId, people, each] = [JOBS[(i * 5 + back) % JOBS.length], 1 + ((i + back) % 3), 4 + (i % 3)];
    return { id: `f${back}-${i}`, date: `${month}-${String(2 + Math.floor((i * 26) / n)).padStart(2, "0")}`, role: roleId, unit: i % 3 ? "Centro" : "Vila Nova", people, hours: people * each, pay: people * each * role(roleId).rate };
  });
  return {
    id: `f${back}`, month: -back, missions: n, hours: items.reduce((t, x) => t + x.hours, 0), total: items.reduce((t, x) => t + x.pay, 0), items,
    status: paid ? "Paga" : "Em aberto", ...(paid && { paidOn: `${monthKey(today(), back - 1)}-${15 + back}`, method: back % 2 ? "Pix" : "Boleto" }), ...(paid && back > 2 && { notaFiscal: `Exemplo ${1200 + back}` }),
  };
}

function seed() {
  const day = today();
  const hour = new Date().getHours();
  const now = hour < 18 ? { date: day, start: Math.max(hour + 3, 7) } : { date: addDays(day, 1), start: 8 };
  const running = hour >= 14 ? "finalizada" : hour >= 8 ? "presente" : "confirmada";
  const d = (n) => addDays(day, n);
  let n = 0;
  const make = (roleId, unit, date, start, hours, seats, people = [], extra) => ({
    id: `m${++n}`, role: roleId, company: "modelo", place: "Mercado Modelo", unit, km: unit === "Centro" ? 1.2 : 3.4,
    date, start, hours, seats, rate: role(roleId).rate, notes: "", code: code(), people: people.map((p) => (p.status === "presente" && p.in == null ? { ...p, in: start } : p)), address: ADDRESS[unit] || ADDRESS[extra?.place] || "", needs: null, perks: [], bonus: 0,
    by: unit === "Vila Nova" ? "Rui Tavares" : "Sônia Prates", at: `${addDays(date, -3)}T${unit === "Vila Nova" ? "15:40" : "09:15"}`, batch: `s${n}`, opensOn: addDays(date, -FIRST_RULES.BOOK_AHEAD), ...(!extra?.company && { prepaid: !FIRST_RULES.BILLING, taxa: FIRST_RULES.COMPANY_FEE }), ...extra,
  });
  const other = (place, unit, dist) => ({ company: "outra", place, unit, km: dist });
  const friday = ((5 - parse(day).getDay() + 7) % 7) || 7;
  const past = (weeks, items) => ({ date: d(friday - 7 * weeks), items: items.map(([r, back, value]) => ({ role: r, place: "Mercado Modelo", date: d(friday - 7 * weeks - back), pay: value })) });

  return {
    version: VERSION, born: Date.now(), day,
    worker: { name: "Marina Alves", rating: 4.8, done: 23, trainings: ["caixa"] },
    company: {
      name: "Mercado Modelo", units: ["Centro", "Vila Nova"],
      managers: [{ name: "Sônia Prates", job: "Gerente, Centro" }, { name: "Rui Tavares", job: "Gerente, Vila Nova" }],
      favorites: ["p2"], blocked: [],
      wallet: { Centro: 1480, "Vila Nova": 620 },
      moves: [
        { id: "v3", unit: "Vila Nova", kind: "estorno", value: 3 * withFee(72, FIRST_RULES.COMPANY_FEE), by: "Rui Tavares", at: `${d(-6)}T10:05`, text: "Missão cancelada", detail: `Reposição, ${dayShort(d(-6))}`, ...(!FIRST_RULES.BILLING && { fee: 3 * feeOf(72, FIRST_RULES.COMPANY_FEE) }) },
        { id: "v2", unit: "Vila Nova", kind: "recarga", value: 620, by: "Sônia Prates", at: `${d(-9)}T11:20`, text: "Pix" },
        { id: "v1", unit: "Centro", kind: "recarga", value: 1480, by: "Sônia Prates", at: `${d(-9)}T11:18`, text: "Pix" },
      ],
      invoices: [[1, 18], [2, 15], [3, 11], [4, 16], [5, 9], [6, 6]].map(([back, n]) => invoice(back, n, back > 1)),
    },
    missions: [
      make("reposicao", "Centro", now.date, now.start, 4, 4, [{ id: ME, name: "Marina Alves", status: "reservada", hoursOk: false, rating: 0 }, person(0, "confirmada"), person(1, "confirmada")], { notes: "Abastecer o corredor de bebidas. Procure Sônia na entrada de serviço." }),
      make("caixa", "Vila Nova", day, 8, 6, 3, [person(2, running), person(3, running), person(4, running)]),
      make("estoque", "Centro", day, 17, 4, 2, [person(5, "confirmada")], { perks: ["lanche", "armario"] }),
      make("limpeza", "Centro", d(-1), 7, 4, 3, [person(6, "finalizada"), person(7, "finalizada"), person(8, "finalizada")]),
      make("pedidos", "Vila Nova", d(-2), 9, 6, 2, [person(9, "finalizada", { hoursOk: true, rating: 5 }), person(10, "finalizada", { hoursOk: true, rating: 4 })]),
      make("caixa", "Centro", d(1), 14, 4, 3, [person(3, "reservada")]),
      make("hortifruti", "", d(1), 9, 4, 2, [], other("Empório Exemplo", "", 2.6)),
      make("padaria", "", d(1), 16, 4, 1, [], { ...other("Padaria Exemplo", "", 1.1), perks: ["refeicao"] }),
      make("inventario", "Centro", d(2), 22, 6, 3, [], { bonus: 20, rate: 24, perks: ["refeicao", "transporte"], notes: "Contagem do depósito com a loja fechada." }),
      make("atendimento", "", d(3), 9.5, 4.5, 2, [person(2, "reservada"), person(4, "reservada")], { ...other("Empório Exemplo", "", 2.6), needs: { rating: 4, trainings: ["atendimento"], seal: "" } }),
      make("reposicao", "Vila Nova", d(2), 13, 6, 4, [person(0, "reservada"), person(6, "reservada")]),
      make("caixa", "", d(2), 8, 5, 2, [], other("Padaria Exemplo", "", 1.1)),
      make("pedidos", "Centro", d(3), 10, 4, 2),
      make("limpeza", "", d(3), 7, 3, 1, [], other("Empório Exemplo", "", 2.6)),
      make("estoque", "Centro", d(4), 8, 6, 3, [person(1, "reservada")]),
      make("hortifruti", "Vila Nova", d(5), 7, 5, 2),
      make("caixa", "", d(6), 15, 5, 2, [], other("Empório Exemplo", "", 2.6)),
      make("reposicao", "Centro", d(7), 14, 4, 3),
      // Dias anteriores: o que a empresa tem para conferir e o histórico dela.
      make("caixa", "Centro", d(-3), 9, 4, 3, [
        person(11, "analise", { issue: { kind: "saida", from: "09:00", to: "13:00", hours: 4, reason: "codigo", text: "O caixa estava cheio e não achei quem tinha o código.", on: d(-2), stage: "loja" } }),
        person(4, "confirmada"), person(1, "finalizada", { hoursOk: true })]),
      make("estoque", "Vila Nova", d(-4), 7, 6, 2, [person(2, "finalizada", { hoursOk: true, rating: 5, ratingText: "Organizou o depósito inteiro." }), person(5, "finalizada", { hoursOk: true, rating: 5 })]),
      make("hortifruti", "Centro", d(-5), 6, 5, 2, [person(8, "finalizada", { hoursOk: true, rating: 4 }), person(0, "falta", { was: "confirmada", undoUntil: new Date(parse(d(-5)).getTime() + (11 + FIRST_RULES.UNDO_ABSENCE) * 36e5).toISOString() })]),
      make("reposicao", "Vila Nova", d(-6), 14, 4, 3, [], { canceled: true, prepaid: true, settled: true }),
      make("limpeza", "Vila Nova", d(-8), 7, 3, 2, [person(6, "finalizada", { hoursOk: true, rating: 5 }), person(7, "finalizada", { hoursOk: true, rating: 4 })]),
      make("reposicao", "Centro", d(-10), 13, 5, 4, [person(1, "finalizada", { hoursOk: true, rating: 5 }), person(3, "finalizada", { hoursOk: true, rating: 4 }), person(9, "finalizada", { hoursOk: true, rating: 5 }), person(10, "finalizada", { hoursOk: true, rating: 5 })]),
    ],
    events: [], holds: [],
    next: { date: d(friday), items: [{ role: "caixa", place: "Mercado Modelo", date: d(-1), pay: 80 }, { role: "reposicao", place: "Empório Exemplo", date: d(-2), pay: 72 }] },
    paid: [
      past(5, [["reposicao", 6, 72], ["estoque", 4, 72]]),
      past(4, [["caixa", 6, 80], ["caixa", 5, 120], ["limpeza", 3, 68]]),
      past(3, [["reposicao", 5, 108]]),
      past(2, [["caixa", 6, 80], ["pedidos", 4, 108], ["reposicao", 3, 72], ["caixa", 2, 80]]),
      past(1, [["estoque", 6, 108], ["caixa", 3, 120]]),
    ],
  };
}

const cents = (n) => Math.round(n * 100) / 100;
const stampNow = () => { const d = new Date(); return `${iso(d)}T${clock(d.getHours() + d.getMinutes() / 60)}`; };
/** Valor da hora já com o adicional. */
export const rateWith = (base, bonus = 0) => cents(base * (1 + bonus / 100));
/** O que a empresa paga por uma pessoa nestas horas, com a taxa que valia na publicação. */
const costFor = (m, hours) => withFee(cents(hours * m.rate), m.taxa ?? 0);
const costs = (m) => costFor(m, m.hours);
let serial = 0;
const event = (to, title, m, text = "") => ({ id: `e${Date.now()}-${serial++}`, to, title, text: `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}.${text ? ` ${text}` : ""}`, mission: m.id, at: stampNow() });
/** Movimento no saldo de uma unidade. kind: recarga, missao, estorno, devolucao ou ajuste. fee: quanto do valor é a taxa. */
const moved = (company, unit, value, kind, by, text, m, fee = 0) => ({
  ...company, wallet: { ...company.wallet, [unit]: cents((company.wallet?.[unit] || 0) + value) },
  moves: [{ id: `v${Date.now()}-${serial++}`, unit, kind, value: cents(value), by, at: stampNow(), text, ...(fee && { fee: cents(fee) }), ...(m && { mission: m.id, detail: `${role(m.role).name}, ${dayShort(m.date)}` }) }, ...(company.moves || [])],
});
/** Suspensão contada em horas, com a regra da reserva. kind: "falta" ou "sem-confirmar". endsAt é o fim exato; until, o dia dele. */
const pauseFor = (mission, kind, from, hours, ruleVersion) => { const end = new Date(from + hours * 36e5); return { mission, kind, ...(kind === "falta" && rulesOf(ruleVersion).PAUSE_NO_ADVANCE && { noAdvance: true }), on: iso(new Date(from)), endsAt: end.toISOString(), until: iso(end), hours, ruleVersion, appeal: null }; };
/** O instante em que a suspensão termina. A guardada antes de contar em horas acaba na virada do dia. */
export const pauseEnd = (p) => (p.endsAt ? Date.parse(p.endsAt) : parse(p.until).getTime());
const pauseEvent = (m, pause, why) => ({ ...event("voce", "Suas reservas estão suspensas", m, `${why} Você volta a reservar em ${when(pause)}.`) });
/** "26/12, às 14h30" */
export const when = (p) => { const d = new Date(pauseEnd(p)); return `${shortDate(iso(d))}, às ${hourText(d.getHours() + d.getMinutes() / 60)}`; };
function sweep(s) {
  let { company } = s;
  let { pause } = s;
  const events = [];
  let touched = false;
  const missions = s.missions.map((m) => {
    if (m.canceled) return m;
    let next = m;
    // O prazo e as horas são os da reserva: trocar a regra não tira o lugar de quem já tinha reservado.
    const gone = m.people.filter((p) => p.status === "reservada" && hoursUntil(m) < termOf(p, "CONFIRM_UNTIL", m.role));
    if (gone.length) {
      next = { ...m, people: m.people.filter((p) => !gone.includes(p)), lost: [...(m.lost || []), ...gone.map((p) => p.id)] };
      gone.forEach((p) => {
        if (p.id === ME) {
          // Conta do fim do prazo, e não de quando o aplicativo abriu.
          next.lostRules = termsOf(rulesOf(p.ruleVersion, m.role));
          const time = termOf(p, "PAUSE_UNCONFIRMED", m.role), why = "Faltou confirmar a presença, e o lugar foi liberado. Não conta como falta.";
          if (!time) { events.push(event("voce", "Você perdeu o lugar", m, why)); return; }
          const mine = pauseFor(m.id, "sem-confirmar", Date.now() + (hoursUntil(m) - termOf(p, "CONFIRM_UNTIL", m.role)) * 36e5, time, p.ruleVersion);
          if (!pause || pauseEnd(pause) < pauseEnd(mine)) pause = mine;
          events.push(pauseEvent(m, mine, why));
        }
        if (m.company === "modelo") events.push(event("empresa", `${p.name} não confirmou`, m, "A pessoa perdeu o lugar, e a missão abriu de novo."));
      });
    }
    if (m.prepaid && !m.settled && hoursUntil(m) + m.hours < 0) {
      const empty = next.seats - next.people.length;
      if (empty > 0) company = moved(company, m.unit, empty * costs(m), "estorno", "", "Lugares não ocupados", m);
      next = { ...next, settled: true };
    }
    touched ||= next !== m;
    return next;
  });
  return touched ? { ...s, company, missions, pause, events: [...events, ...(s.events || [])] } : s;
}

let state = null;
const subs = new Set();
const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.version === VERSION && saved.day === today()) return sweep(saved);
  } catch {}
  return null;
};
const save = (next) => {
  if (sampleOn()) return; // no guia, a conta é só para olhar
  if (LIVE) return console.error("Dado de exemplo não entra na conta de verdade.");
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((fn) => fn());
};

let shown = null; // a conta de exemplo do guia, nova a cada dia
const sample = () => (shown?.day === today() ? shown : (shown = sweep(seed())));
export function getSnapshot() {
  if (sampleOn()) return sample();
  if (LIVE) return baseNow();
  if (!state) {
    state = read();
    if (!state) { state = seed(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
  }
  return state;
}
/** Regra trocada no painel: a tela aberta desenha de novo, com os mesmos dados. */
onRules(() => { if (shown) shown = { ...shown }; if (LIVE) return redraw(); if (state) { state = { ...state }; subs.forEach((fn) => fn()); } });
/** O relógio também muda os dados: confirmação que venceu, sobra de missão paga antes. */
const tick = () => { if (sampleOn()) return; const s = getSnapshot(); const next = sweep(s); if (next !== s) save(next); };
let clockwork;
const onStorage = (e) => {
  if (e.key !== KEY) return;
  state = read() || state;
  subs.forEach((fn) => fn());
};
export function subscribe(fn) {
  const off = onSample(fn), stop = listen(fn);
  return () => { off(); stop(); };
}
function listen(fn) {
  if (LIVE) return onBase(fn);
  if (!subs.size) { window.addEventListener("storage", onStorage); clockwork = setInterval(tick, 20000); }
  subs.add(fn);
  return () => { subs.delete(fn); if (!subs.size) { window.removeEventListener("storage", onStorage); clearInterval(clockwork); } };
}

const editMission = (id, change) => save({ ...getSnapshot(), missions: getSnapshot().missions.map((m) => (m.id === id ? { ...m, ...change(m) } : m)) });
const byId = (id) => getSnapshot().missions.find((m) => m.id === id);
/** Aviso no sino da outra parte. to: "voce" ou "empresa". */
const tell = (to, title, m, text) => save({ ...getSnapshot(), events: [event(to, title, m, text), ...(getSnapshot().events || [])] });
/** Devolve (ou cobra, se negativo) o saldo da unidade. Só vale para missão paga antes. people: a parte das pessoas; sem ela, são lugares inteiros. */
function refund(id, value, text, by = "", people) {
  const s = getSnapshot();
  const m = byId(id);
  if (m.prepaid && value) save({ ...s, company: moved(s.company, m.unit, value, value > 0 ? "estorno" : "missao", by, text, m, value - (people ?? (value / costs(m)) * pay(m))) });
}
/** Quem está usando a conta da empresa, para o extrato dizer quem mexeu no saldo. */
const boss = () => { const c = companyStore.get(); return (c.gestores.find((g) => g.id === c.quem) || c.gestores[0])?.nome || ""; };
const editPerson = (id, who, change) => editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, ...change } : p)) }));

/* Autônomo */
export const pauseOf = ({ pause }) => (pause && pauseEnd(pause) > Date.now() ? pause : null);
/** Com a falta, as reservas que ainda não começaram caem. Cada uma vira um aviso. */
function dropBookings(s) {
  const falls = (m) => !m.canceled && hoursUntil(m) > 0 && m.people.some((p) => p.id === ME && ["reservada", "confirmada"].includes(p.status));
  const gone = s.missions.filter(falls);
  return {
    ...s, missions: s.missions.map((m) => (falls(m) ? { ...m, people: m.people.filter((p) => p.id !== ME) } : m)),
    events: [...gone.flatMap((m) => [event("voce", "Sua reserva caiu", m, "Com a falta, as suas reservas são desfeitas. Esta não conta como outra falta."), ...(m.company === "modelo" ? [event("empresa", `A reserva de ${s.worker.name} caiu`, m, "O lugar voltou para a lista de missões.")] : [])]), ...(s.events || [])],
  };
}
/** Demonstração: registra uma falta de exemplo e suspende as reservas. */
export function demoPause() {
  const s = getSnapshot();
  if (pauseOf(s)) return;
  const { version, values } = rulesNow();
  const day = addDays(today(), -1);
  const missed = {
    id: "falta", role: "estoque", company: "outra", place: "Empório Exemplo", unit: "", km: 2.6, date: day, start: 13, hours: 4, seats: 2,
    rate: role("estoque").rate, notes: "", code: code(), people: [{ id: ME, name: s.worker.name, status: "falta", absentAt: new Date().toISOString(), hoursOk: false, rating: 0, ruleVersion: version }],
  };
  const pause = pauseFor("falta", "falta", Date.now(), values.PAUSE_DAYS[0] * 24, version);
  const fell = dropBookings(s);
  save({ ...fell, missions: [...fell.missions.filter((m) => m.id !== "falta"), missed], pause, events: [pauseEvent(missed, pause, "Você faltou à missão."), ...fell.events] });
}
/** Demonstração: faltou confirmar a presença de uma missão que começa em pouco tempo. */
const UNCONFIRMED = "sem-confirmar";
export const unconfirmed = (s) => pauseOf(s)?.kind === "sem-confirmar";
export function demoUnconfirmed(on) {
  const s = getSnapshot();
  const missions = s.missions.filter((m) => m.id !== UNCONFIRMED);
  if (!on) return save({ ...s, missions, pause: unconfirmed(s) ? null : s.pause });
  const { version, values } = rulesNow();
  const d = new Date(Date.now() + 1.5 * 36e5);
  const start = Math.ceil((d.getHours() + d.getMinutes() / 60) * 2) / 2;
  const m = {
    id: UNCONFIRMED, role: "estoque", company: "outra", place: "Empório Exemplo", unit: "", km: 2.6, date: iso(d), start, hours: 4, seats: 2,
    rate: role("estoque").rate, notes: "", code: code(), people: [], lost: [ME], lostRules: termsOf(values),
  };
  const pause = pauseFor(UNCONFIRMED, "sem-confirmar", Date.now(), values.PAUSE_UNCONFIRMED || FIRST_RULES.PAUSE_UNCONFIRMED, version);
  save({ ...s, missions: [...missions, m], pause, events: [pauseEvent(m, pause, "Faltou confirmar a presença, e o lugar foi liberado. Não conta como falta."), ...(s.events || [])] });
}
/** Demonstração: a justificativa foi aceita. Somem esta falta e a suspensão dela; se outra falta ainda vale, a suspensão é contada de novo. */
export function endPause() {
  const s = getSnapshot();
  const id = s.pause?.mission;
  const missions = s.missions.filter((m) => m.id !== id || id !== "falta").map((m) => (m.id === id ? { ...m, people: m.people.filter((p) => p.id !== ME) } : m));
  save({ ...s, missions, pause: pauseLeft(missions, null) });
}
/** appeal: { reason, text, on } ou null para retirar. Justificar de novo apaga a recusa anterior. */
const justifyNow = (appeal) => { const { denied, ...pause } = getSnapshot().pause; save({ ...getSnapshot(), pause: { ...pause, ...(!appeal && denied && { denied }), appeal } }); };
/** A equipe não aceitou a justificativa. A suspensão continua, com o motivo que ela escreveu; sem um, entra o de exemplo. */
export function denyAppeal(reason = "") {
  const s = getSnapshot();
  if (!s.pause?.appeal) return;
  const denied = { ...s.pause.appeal, motivo: reason.trim() || "A loja mostrou que ninguém avisou antes do início. Este motivo é um exemplo.", em: today() };
  save({ ...s, pause: { ...s.pause, appeal: null, denied }, events: [{ id: `e${Date.now()}-${serial++}`, to: "voce", title: "Sua justificativa não foi aceita", text: "Veja o motivo na sua suspensão.", at: stampNow() }, ...(s.events || [])] });
}

/** A turma presencial em que a pessoa está inscrita ocupa o horário, como outra missão. */
function noClass(m, then) {
  const t = classAt(m, workerStore.get().turmas);
  if (t) throw Object.assign(new Error(`Você tem uma turma neste horário: ${saysClass(t)}. ${then}`), { code: "horario-de-turma", status: 422 });
}
/** seen: a versão das regras que a tela mostrou. Se um prazo ou uma suspensão mudou desde então, a pessoa vê o novo antes de aceitar. */
function reserveNow(id, seen, before) {
  const { version } = rulesNow(), kind = byId(id).role, values = rulesFor(kind); // as da função, se ela tiver as próprias
  if (seen && seen !== version && !sameTerms(rulesOf(seen, kind), values)) throw Object.assign(new Error("As regras da reserva mudaram. Veja os novos prazos e reserve de novo."), { code: "regra-mudou", status: 409, ruleVersion: version });
  before?.();
  const { missions } = getSnapshot();
  if (pauseOf(getSnapshot())) return;
  if (noShirtToBook(byId(id), workerStore.get())) throw Object.assign(new Error("Para reservar, você precisa da camiseta. Peça a sua ou envie uma foto da que você já tem, em Camiseta."), { code: "sem-camiseta", status: 422 });
  noClass(byId(id), "Para reservar, cancele a inscrição.");
  editMission(id, (m) => {
    if (notOpenYet(m) || clashOf(m, missions) || rowLimit(m, missions, ME) || m.canceled || hoursUntil(m) <= 0 || !qualifies(m, getSnapshot()) || reviewOf(m, getSnapshot(), workerStore.get()) || m.barred?.includes(ME) || m.people.length >= m.seats || m.people.some((p) => p.id === ME)) return {};
    return { people: [...m.people, { id: ME, name: getSnapshot().worker.name, status: hoursUntil(m) < values.CONFIRM_FROM ? "confirmada" : "reservada", hoursOk: false, rating: 0, ruleVersion: version }] };
  });
}
function cancelReservationNow(id) {
  const s = getSnapshot();
  const m = s.missions.find((x) => x.id === id);
  save({ ...s, cancels: [{ role: m.role, place: m.place, date: m.date, on: today() }, ...(s.cancels || [])] });
  editMission(id, (x) => ({ people: x.people.filter((p) => p.id !== ME) }));
  if (m.company === "modelo") tell("empresa", `${s.worker.name} cancelou`, m, "O lugar voltou para a lista de missões.");
}
const STARS = [5, 5, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5];
const WORDS = ["Chegou no horário e deixou tudo organizado.", "Entendeu rápido o que precisava ser feito.", "Bom trabalho. Só faltou avisar na saída.", "Muita atenção com os clientes.", "Ajudou a equipe sem ninguém pedir.", "Trabalho rápido e cuidadoso.", "Seguiu tudo o que foi combinado.", "Foi bem. Pode conferir melhor as validades.", "Já pode voltar!"];
const OLD = ["caixa", "reposicao", "estoque", "limpeza"];
/** Avaliações de exemplo: as missões pagas e, antes delas, outras até o total de missões feitas. */
function reviewsNow({ paid, worker }) {
  const items = paid.flatMap((w) => w.items).sort((a, b) => b.date.localeCompare(a.date));
  const first = items.at(-1);
  const older = Array.from({ length: Math.max(0, worker.done - items.length) }, (_, n) => ({ role: OLD[n % OLD.length], place: first.place, date: addDays(first.date, -4 * (n + 1)) }));
  return [...items, ...older]
  .map((i, n) => ({ id: `${i.date}-${i.role}`, role: i.role, place: i.place, date: i.date, stars: STARS[n % STARS.length], text: WORDS[n % WORDS.length] }));
}
/** O que quem trabalhou achou da empresa: exemplos e, antes deles, as notas dadas neste aparelho. */
function companyReviewsNow({ missions, day }) {
  if (!missions.some((m) => m.company === "modelo" && m.date < day && m.people.length)) return []; // ninguém trabalhou ainda
  const mine = missions.filter((m) => m.company === "modelo").flatMap((m) => m.people.filter((p) => p.storeRating > 0).map((p) => ({ id: `${m.id}-${p.id}`, who: p.id, name: p.name, role: m.role, date: m.date, stars: p.storeRating, text: p.storeText })));
  const samples = [["caixa", 4, 5, "Me explicaram tudo na chegada. Equipe tranquila."], ["reposicao", 7, 4, "Bom lugar. Demorou um pouco para liberarem a entrada."], ["estoque", 9, 5, "Tudo organizado e com água à disposição."], ["limpeza", 12, 5, "Material separado e horário respeitado."], ["pedidos", 15, 3, "Fiquei sem saber com quem falar no começo."], ["caixa", 18, 5, "Fui bem recebido e saí no horário certo."], ["reposicao", 22, 5, "Voltaria com certeza."], ["estoque", 26, 4, "Muito peso, mas a equipe ajudou."]]
    .map(([r, back, stars, text], i) => ({ id: `e${i}`, name: NAMES[(i * 5 + 1) % NAMES.length], role: r, date: addDays(day, -back), stars, text }));
  return [...mine, ...samples];
}
async function confirmPresenceNow(id) { await wait(700); editPerson(id, ME, { status: "confirmada" }); }
async function checkCodeNow(id, typed) {
  await wait(700);
  if (getSnapshot().missions.find((m) => m.id === id).code !== typed) throw Object.assign(new Error("Código incorreto. Confira com a loja."), { code: "codigo", status: 400 });
}
/** Como na API: sem a marca de que recebeu a camiseta, a entrada não abre. */
const needShirt = (id) => { const p = mineIn(id); if (!workerStore.get().camisetaEm && needsShirt(rulesOf(p.ruleVersion, byId(id).role))) throw Object.assign(new Error("Você ainda não recebeu a camiseta, e ela é obrigatória para começar a missão. Veja o seu pedido em Camiseta ou fale com o suporte."), { code: "sem-camiseta", status: 422 }); };
const checkInNow = (id) => needShirt(id) || editPerson(id, ME, { status: "presente", in: nowAt(byId(id)) });
const checkOutNow = (id) => editPerson(id, ME, { status: "finalizada", out: nowAt(byId(id)) });
/** Chegou sem código: vale o horário de agora, e a missão passa por análise no fim. */
const checkInManualNow = (id) => needShirt(id) || editPerson(id, ME, { status: "presente", manual: true, in: nowAt(byId(id)) });

/* Missão sem check-in ou check-out. issue: { kind, from, to, hours, reason, text, on, stage, offer } */
async function reportHoursNow(id, report) { await wait(800); editPerson(id, ME, { status: "analise", issue: { ...report, on: today(), stage: "loja" } }); }
const mineIn = (id, who = ME) => getSnapshot().missions.find((m) => m.id === id).people.find((p) => p.id === who);
/** Fecha a conta de uma pessoa: o valor fica gravado, e a sobra volta se a missão foi paga antes. */
const settle = (id, hours, who = ME, by = "") => {
  const m = byId(id);
  const value = cents(hours * m.rate);
  // O dia do repasse é o da regra deste instante, e fica guardado.
  const { version, values } = rulesNow();
  editPerson(id, who, { status: "finalizada", hoursOk: true, value, payOn: payoutOf(today(), values.PAYOUT_DAY, values.PAYOUT_HOLIDAY), payRule: version });
  refund(id, cents(costFor(m, agreed(m, m.people.find((p) => p.id === who))) - costFor(m, hours)), "Horas não trabalhadas", by, cents(agreed(m, m.people.find((p) => p.id === who)) * m.rate - value));
};
const settleIssueNow = (id, who = ME) => settle(id, mineIn(id, who).issue.hours, who);
const acceptOfferNow = (id, who = ME) => settle(id, mineIn(id, who).issue.offer.hours, who);
const askReviewNow = (id, who = ME) => editPerson(id, who, { issue: { ...mineIn(id, who).issue, stage: "revisao" } });
/** A loja informa outro horário de saída. Sem horário (demonstração), a metade do tempo. */
function storeDisagreesNow(id, to, who = ME, outDay = undefined) {
  const { issue } = mineIn(id, who);
  const m = byId(id), hours = to ? readReport(m, mineIn(id, who), { from: issue.from, to, outDay }, issue.hours).span : issue.hours / 2;
  editPerson(id, who, { issue: { ...issue, stage: "outro", offer: { hours, to: clock(toHours(issue.from) + hours), ...(outDay && { outDay }) } } });
}
/** Demonstração: a equipe do Ponto União decide a revisão. result: "pessoa" ou "loja". */
export function teamDecides(id, result, reason = "") {
  const { issue } = mineIn(id);
  const hours = result === "pessoa" ? issue.hours : issue.offer.hours;
  settle(id, hours);
  editPerson(id, ME, { issue: { ...issue, decisao: { resultado: result, motivo: reason.trim() || "Conferimos os registros dos dois lados. Este motivo é um exemplo.", hours } } });
}
/** Demonstração: a equipe decide a entrada negada. Contra a pessoa, vira falta. */
export function teamDecidesDenied(id, ok, reason = "") {
  const { denied } = mineIn(id);
  if (!ok) markAbsentNow(id, ME);
  editPerson(id, ME, { denied: { ...denied, stage: ok ? "certa" : "revisao", decisao: { resultado: ok ? "certa" : "falta", motivo: reason.trim() || "Ouvimos você e a loja. Este motivo é um exemplo." } } });
}
/** Demonstração: check-out sem internet com código errado. O servidor abriu a análise, e a pessoa pode corrigir. */
const AUTO = "sem-codigo";
export const autoIssue = ({ missions }) => missions.some((m) => m.id === AUTO);
export function demoAutoIssue(on) {
  const s = getSnapshot();
  const rest = s.missions.filter((m) => m.id !== AUTO);
  const day = addDays(today(), -1);
  save({ ...s, missions: !on ? rest : [...rest, {
    id: AUTO, role: "estoque", company: "outra", place: "Empório Exemplo", unit: "", km: 2.6, date: day, start: 18, hours: 4, seats: 2, rate: role("estoque").rate, notes: "", code: code(),
    people: [{ id: ME, name: s.worker.name, status: "analise", hoursOk: false, rating: 0, in: 18, out: 21.5, issue: { kind: "saida", from: "18:00", to: "21:30", hours: 3.5, reason: "codigo", text: "Check-out feito sem internet.", on: day, stage: "loja", auto: true } }],
  }] });
}
/** Demonstração: o CEP da pessoa ainda não foi localizado, então nenhuma missão diz a distância. */
export const noPlace = ({ missions }) => missions.some((m) => m.far !== undefined);
export function demoNoPlace(on) {
  const s = getSnapshot();
  save({ ...s, missions: s.missions.map(({ far, ...m }) => (on ? { ...m, km: null, far: far ?? m.km } : { ...m, km: far ?? m.km })) });
}
/** Demonstração: duas missões de ontem, uma sem check-out e outra sem check-in. */
export function demoIssue() {
  const s = getSnapshot();
  const day = addDays(today(), -1);
  const make = (id, roleId, place, km, start, status) => ({
    id, role: roleId, company: "outra", place, unit: "", km, date: day, start, hours: 4, seats: 2, rate: role(roleId).rate, notes: "", code: code(),
    people: [{ id: ME, name: s.worker.name, status, hoursOk: false, rating: 0 }],
  });
  save({ ...s, missions: [...s.missions.filter((m) => !["sem-saida", "sem-entrada"].includes(m.id)), make("sem-saida", "reposicao", "Empório Exemplo", 2.6, 8, "presente"), make("sem-entrada", "caixa", "Padaria Exemplo", 1.1, 14, "confirmada")] });
}
/** stars 0 é "agora não": a missão sai da frente sem nota. */
const rateStoreNow = (id, stars, text = "") => editPerson(id, ME, { storeRating: stars, storeText: text });
/** items: ganhos já confirmados que a pessoa quer receber agora. seen: { fee, until }, o que a tela mostrou. O Pix espera a equipe enviar. */
function advanceNow(items, seen) {
  const s = getSnapshot();
  const { version, values } = rulesNow();
  needPart(values.ADVANCE);
  if (pauseOf(s)?.noAdvance) throw Object.assign(new Error(`Você está em suspensão por falta e não pode antecipar até ${when(s.pause)}. O Pix da semana sai normalmente.`), { code: "suspensa", status: 422 });
  const { pct, fee, until } = quoteAdvance(items, values, today());
  if (seen && (seen.fee !== fee || seen.until !== until)) throw Object.assign(new Error("A taxa ou o prazo mudou. Confira os valores novos e confirme de novo."), { code: "regra-mudou", status: 409 });
  const pix = { id: `a${Date.now()}`, date: today(), at: stampNow(), week: earnings(s).next.date, fee, pct, until, ruleVersion: version, situacao: "enviando", items };
  save({ ...s, falhou: null, advances: [...(s.advances || []), pix] });
  return pix;
}
function finishTrainingNow(roleId) {
  const s = getSnapshot();
  // Desligar só é possível quando nada pede curso. Se algo ainda pede, a pessoa não pode ficar presa.
  needPart(rulesNow().values.COURSES || ROLES.some((r) => r.training && r.id === roleId) || s.missions.some((m) => m.needs?.trainings?.includes(roleId)));
  const way = wayOf(configNow().apoio.cursos.find((c) => c.id === roleId));
  if (way === "presencial") throw Object.assign(new Error("Este treinamento é presencial. Veja as turmas em Cursos, Presenciais."), { code: "so-presencial" });
  if (way === "ambos") { keepLesson(roleId, APP_PART); if (!local.classDone(roleId)) return; }
  save({ ...s, worker: { ...s.worker, trainings: [...new Set([...s.worker.trainings, roleId])] } });
}

/* Empresa */
/**
 * rate: o valor da hora que a empresa escolheu, sem o adicional; 0 é o da tabela.
 * needs: { rating, trainings, seal } ou null; perks: ids de opcoes.oferece; bonus: % sobre a hora; by: nome de quem publicou;
 * address: rua da unidade; total e ruleVersion: o que a tela mostrou. A missão leva até o fim as regras deste instante; prepaid: debita do saldo da unidade (lança erro se não der).
 */
/** Saldo que não cobre: a mesma recusa da API, ao publicar e ao aumentar os lugares. */
const covered = (company, unit, value) => { if (cents(value) > (company.wallet?.[unit] || 0)) throw Object.assign(new Error("O saldo desta unidade não cobre a missão."), { code: "saldo-insuficiente", status: 422 }); };
/** A empresa em verificação, ou o procurador sem procuração aprovada, não publica nem aumenta lugares. O resto segue, para não prejudicar quem trabalha. */
const checked = () => {
  const s = companyStore.get(), stop = rulesNow().values.PROXY_NEEDS_PAPER !== false && proxyStop(s);
  if (s.verificacao) throw Object.assign(new Error(CHECKING_SAYS), { code: "conta-em-verificacao", status: 422 });
  if (stop) throw Object.assign(new Error(stop.texto), { code: "sem-procuracao", status: 422, estado: stop.estado });
};
async function publishNow({ roleId, unit, days, start, hours, seats, notes, needs = null, perks = [], bonus = 0, rate: wanted = 0, by = "", address = "", prepaid = false, total: seen, ruleVersion }) {
  await wait(900);
  checked();
  const s = getSnapshot();
  const stamp = Date.now();
  const { version } = rulesNow(), values = rulesFor(roleId), price = rateOf(roleId, wanted);
  const rate = rateWith(price.rate, bonus);
  const each = cents(rate * hours);
  const total = cents(withFee(each, values.COMPANY_FEE) * seats * days.length);
  // A regra trocou entre a tela e o toque: ninguém paga um valor nem ganha um prazo que não viu.
  if (ruleVersion && ruleVersion !== version && (seen !== total || rulesOf(ruleVersion, roleId).BOOK_AHEAD !== values.BOOK_AHEAD)) {
    throw Object.assign(new Error(seen !== total ? "O valor mudou. Confira o novo total e publique de novo." : "O dia em que a missão abre para as pessoas mudou. Confira e publique de novo."), { code: "regra-mudou", status: 409, total, ruleVersion: version });
  }
  const refuse = (text, code) => { throw Object.assign(new Error(text), { code, status: 422 }); };
  if (price.error) refuse(price.error, "valor-da-hora");
  if (hours < values.HOURS_MIN || hours > values.HOURS_MAX || seats > values.SEATS_MAX || !values.BONUS.includes(bonus) || (needs?.rating && !values.MIN_RATING.includes(needs.rating))) refuse("As regras desta função mudaram. Confira o horário, as pessoas e o adicional.", "dado-invalido");
  if (prepaid) covered(s.company, unit, total);
  const list = days.map((date, i) => ({
    needs, perks, bonus, baseRate: price.rate, rateKind: price.kind, by, at: stampNow(), batch: `n${stamp}`, address, prepaid, ruleVersion: version, rules: { CHECKIN_FROM: values.CHECKIN_FROM, CHECKOUT_UNTIL: values.CHECKOUT_UNTIL, TOLERANCE: values.TOLERANCE, EXTRA_MAX: values.EXTRA_MAX, SEATS_MAX: values.SEATS_MAX }, taxa: values.COMPANY_FEE, opensOn: addDays(date, -values.BOOK_AHEAD), barred: s.company.blocked || [],
    id: `n${stamp}-${i}`, role: roleId, company: "modelo", place: s.company.name, unit, km: unit === "Centro" ? 1.2 : 3.4,
    date, start, hours, seats, rate, notes, code: code(), people: [],
  }));
  const now = getSnapshot();
  save({ ...now, missions: [...now.missions, ...list], company: prepaid ? moved(now.company, unit, -total, "missao", by, `${list.length} ${list.length === 1 ? "missão publicada" : "missões publicadas"}`, null, cents(each * seats * days.length) - total) : now.company });
  return list.map((m) => m.id);
}
/** Demonstração: pessoas de exemplo aceitam aos poucos e sobra uma vaga para testar. */
export function simulateArrivals(id) {
  const m = getSnapshot().missions.find((x) => x.id === id);
  if (notOpenYet(m)) return () => {}; // ainda não abriu: ninguém pode reservar
  const first = Math.floor(Math.random() * NAMES.length);
  const timers = Array.from({ length: Math.min(m.seats - 1, NAMES.length) }, (_, i) => setTimeout(() => {
    editMission(id, (x) => (x.canceled || x.people.length >= x.seats ? {} : { people: [...x.people, person(first + i, hoursUntil(x) < rulesFor(x.role).CONFIRM_FROM ? "confirmada" : "reservada")] }));
  }, 1500 + i * 900));
  return () => timers.forEach(clearTimeout);
}
/** Só o que não muda o combinado com quem já reservou. */
async function editDetailsNow(id, { seats, notes }) {
  await wait(600);
  const m = byId(id);
  if (seats > m.seats) { checked(); if (m.prepaid) covered(getSnapshot().company, m.unit, (seats - m.seats) * costs(m)); }
  refund(id, cents((m.seats - seats) * costs(m)), seats < m.seats ? "Lugares retirados" : "Lugares a mais", boss());
  editMission(id, () => ({ seats, notes }));
}
/** Troca partes dos dados de exemplo; quem usa são os outros arquivos de services/. */
export const editData = (change) => { const s = getSnapshot(); save({ ...s, ...change(s) }); };
/** Muda só os dados da empresa. É por aqui que services/billing.js grava cobranças, recargas e contestações. */
export const editCompany = (change) => { const s = getSnapshot(); save({ ...s, company: { ...s.company, ...change(s.company) } }); };
/** Demonstração: o pagamento cai na hora. method: "Pix" ou "Boleto". */
function payBillNow(id, method) {
  const s = getSnapshot();
  save({ ...s, company: { ...s.company, invoices: s.company.invoices.map((f) => (f.id === id ? { ...f, status: "Paga", paidOn: today(), method, cobranca: null } : f)) } });
}
/** motivo é opcional, até 200 letras. Só a equipe lê: quem reservou nunca vê. */
const cancelMissionNow = (id, motivo = "") => { const m = byId(id); const back = m.people.filter((p) => p.status === "falta" || p.denied?.stage === "certa").length; refund(id, cents(costs(m) * (m.seats - back)), "Missão cancelada", boss()); editMission(id, () => ({ canceled: true, settled: true, ...(motivo && { cancelReason: motivo.slice(0, 200) }) })); };
/** Confirma o que o check-in e o check-out registraram. */
const confirmHoursNow = (id, who) => { const m = byId(id); settle(id, workedHours(m, m.people.find((p) => p.id === who)), who, boss()); };
/** Guarda a situação anterior, para a loja poder desfazer. */
const markAbsentNow = (id, who) => {
  const until = (p) => new Date(Date.now() + rulesOf(p.ruleVersion, byId(id).role).UNDO_ABSENCE * 36e5).toISOString();
  editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, status: "falta", was: p.status, absentAt: new Date().toISOString(), undoUntil: until(p) } : p)) }));
  const m = byId(id);
  refund(id, costs(m), "Falta", boss());
  if (who !== ME) return;
  // A suspensão cresce com as faltas dos últimos 30 dias.
  const { ruleVersion } = m.people.find((p) => p.id === who);
  const { ABSENCE_WINDOW, PAUSE_DAYS: steps } = rulesOf(ruleVersion, m.role); // as da reserva
  const from = addDays(today(), -ABSENCE_WINDOW);
  const n = getSnapshot().missions.filter((x) => x.date >= from && x.people.some((p) => p.id === ME && p.status === "falta")).length;
  const days = steps[Math.min(n, steps.length) - 1];
  const pause = pauseFor(id, "falta", Date.now(), days * 24, ruleVersion);
  const before = getSnapshot(), fell = dropBookings(before);
  save({ ...fell, pause, events: [pauseEvent(m, pause, "Você faltou à missão."), ...fell.events] });
  // Guarda quais reservas caíram: se a falta for desfeita, a pessoa sabe o que pode reservar de novo.
  const kept = new Set(fell.missions.filter((x) => x.people.some((p) => p.id === ME)).map((x) => x.id));
  editPerson(id, ME, { dropped: before.missions.filter((x) => !kept.has(x.id) && x.people.some((p) => p.id === ME)).map((x) => x.id) });
};
/** As suspensões das faltas que sobraram, contadas de novo: sem a anterior, a segunda vira a primeira. Vale a que termina por último. */
function pauseLeft(missions, old) {
  if (old && old.kind !== "falta") return old;
  const left = missions.flatMap((m) => m.people.filter((p) => p.id === ME && p.status === "falta" && p.absentAt).map((p) => ({ m, p }))).sort((a, b) => a.p.absentAt.localeCompare(b.p.absentAt));
  const pauses = left.map(({ m, p }, i) => {
    const { ABSENCE_WINDOW, PAUSE_DAYS: steps } = rulesOf(p.ruleVersion, m.role);
    const from = Date.parse(p.absentAt), since = addDays(iso(new Date(from)), -ABSENCE_WINDOW);
    const n = left.slice(0, i + 1).filter((x) => x.m.date >= since || x.p === p).length;
    return pauseFor(m.id, "falta", from, steps[Math.min(n, steps.length) - 1] * 24, p.ruleVersion);
  }).filter((x) => pauseEnd(x) > Date.now()).sort((a, b) => pauseEnd(b) - pauseEnd(a));
  return pauses.length ? { ...pauses[0], ...(old?.mission === pauses[0].mission && { appeal: old.appeal, ...(old.denied && { denied: old.denied }) }) } : null;
}
function undoAbsentWith(id, who, title, by, why = "") {
  const { dropped = [] } = mineIn(id, who);
  editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, status: p.was || "confirmada", was: undefined, absentAt: undefined, undoUntil: undefined, dropped: undefined } : p)) }));
  const m = byId(id);
  refund(id, -costs(m), "Falta desfeita", by);
  if (who !== ME) return;
  const s = getSnapshot(), pause = pauseLeft(s.missions, s.pause);
  save({ ...s, pause });
  // Não voltam sozinhas: o lugar pode ser de outra pessoa.
  const fell = dropped.map(byId).filter((x) => x && !x.canceled && hoursUntil(x) > 0);
  const names = fell.slice(0, 3).map((x) => `${role(x.role).name}, ${shortDate(x.date)}, ${time(x)}`).join("; ") + (fell.length > 3 ? `; e mais ${fell.length - 3}` : "");
  const active = pause && pauseEnd(pause) > Date.now();
  tell("voce", title, m, `${why && `${why} `}${active ? `Outra suspensão vale até ${when(pause)}.` : "Você já pode reservar de novo."}${fell.length ? ` ${fell.length === 1 ? "Esta reserva caiu" : "Estas reservas caíram"} com a falta: ${names}.${active ? "" : " Se ainda houver lugar, você pode reservar de novo."}` : ""}`);
}
/** Até quando a loja desfaz, gravado ao marcar, pela regra da reserva. Sem data, o prazo já passou. */
export const canUndoAbsent = (p) => !!p.undoUntil && Date.now() <= Date.parse(p.undoUntil);
const undoAbsentNow = (id, who) => {
  const p = mineIn(id, who);
  if (!canUndoAbsent(p)) throw Object.assign(new Error(`O prazo para desfazer esta falta terminou${p.undoUntil ? ` em ${when({ endsAt: p.undoUntil })}` : ""}. Fale com o suporte.`), { code: "prazo-desfazer", status: 422 });
  undoAbsentWith(id, who, "A loja desfez a falta", boss());
};
/** A equipe do Ponto União desfaz sem prazo, com o motivo que os dois lados leem. */
export function teamUndoAbsent(id, who, reason = "") {
  const why = reason.trim() && (/[.!?]$/.test(reason.trim()) ? reason.trim() : `${reason.trim()}.`);
  const { name } = mineIn(id, who);
  undoAbsentWith(id, who, "A equipe desfez a falta", "Ponto União", why);
  if (byId(id).company === "modelo") tell("empresa", `A falta de ${name} foi desfeita`, byId(id), why);
}
const NOT_CANCELED = {
  "nao-encontrada": "Não encontramos esta reserva nesta conta.", "missao-cancelada": "A loja cancelou esta missão.", "ja-entrou": "A pessoa já entrou nesta missão.", "ja-comecou": "Esta missão já começou.",
};
/** As reservas que a equipe ainda pode cancelar, da mais próxima à mais distante. id é o da missão. */
export const futureBookings = ({ missions }, who = ME) => missions.filter((m) => !m.canceled && hoursUntil(m) > 0 && m.people.some((p) => p.id === who && ["reservada", "confirmada"].includes(p.status))).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
/**
 * A equipe cancela as escolhidas. Não conta como falta nem cancelamento, e o saldo não muda: o valor segue reservado para quem assumir.
 * O motivo é só da equipe: guarde na auditoria, nunca aqui. Devolve { canceladas: [id], naoDeu: [{ id, motivo, texto }] }, como a API.
 */
export function teamCancelBookings(ids, who = ME) {
  const done = [], failed = [];
  for (const id of new Set(ids)) {
    const m = byId(id), p = m?.people.find((x) => x.id === who);
    const why = !p ? "nao-encontrada" : m.canceled ? "missao-cancelada" : !["reservada", "confirmada"].includes(p.status) ? "ja-entrou" : hoursUntil(m) <= 0 ? "ja-comecou" : "";
    if (why) { failed.push({ id, motivo: why, texto: NOT_CANCELED[why] }); continue; }
    editMission(id, (x) => ({ people: x.people.filter((y) => y.id !== who) }));
    if (who === ME) tell("voce", "Sua reserva foi cancelada", m, "Isso não conta como falta. Se tiver dúvida, fale com o suporte.");
    if (m.company === "modelo") tell("empresa", "Um lugar ficou livre", m, "Ele já voltou para a lista de missões.");
    done.push(id);
  }
  return { canceladas: done, naoDeu: failed };
}
const ratePersonNow = (id, who, stars, text = "") => editPerson(id, who, { rating: stars, ratingText: text });

/** Demonstração: empresa que acabou de chegar, sem missão nem fatura. */
export function emptyCompany(name) {
  const s = getSnapshot();
  save({ ...s, missions: s.missions.filter((m) => m.company !== "modelo"), company: { ...s.company, ...(name && { name }), invoices: [], favorites: [], blocked: [], wallet: {}, moves: [], recargas: [] }, events: [] });
}

/** Demonstração: conta com uma missão feita, uma nota, um Pix e uma reserva. */
export function startFew(name) {
  startEmpty(name);
  const s = getSnapshot();
  const paid = seed().paid.at(-1);
  const open = s.missions.find((m) => m.role === "caixa" && hoursUntil(m) > 0 && m.people.length < m.seats);
  save({ ...s, worker: { ...s.worker, rating: 5, done: 1 }, paid: [{ ...paid, items: paid.items.slice(0, 1) }] });
  if (open) reserveNow(open.id);
}

/** Conta recém-aprovada: nenhuma missão feita, nenhum Pix, nenhuma nota. */
export function startEmpty(name) {
  const s = seed();
  save({ ...s, worker: { name, rating: 0, done: 0, trainings: [] }, missions: s.missions.map((m) => ({ ...m, people: m.people.filter((p) => p.id !== ME) })), next: { ...s.next, items: [] }, paid: [] });
}
export const resetDemo = () => save(seed());
export const monthOf = (offset) => { const d = parse(iso(new Date())); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); };

/* Combinados durante a missão */
/** A pessoa avisa que vai se atrasar. minutes: 10, 20, 30... */
const warnLateNow = (id, minutes) => { editPerson(id, ME, { late: minutes }); tell("empresa", `${getSnapshot().worker.name} vai se atrasar`, byId(id), `Chega cerca de ${minutes} minutos depois.`); };
/** A loja não deixou a pessoa entrar: não vira falta, e a loja responde. */
const reportDeniedNow = (id, { reason, text }) => { editPerson(id, ME, { status: "barrada", denied: { reason, text, on: today(), stage: "loja" } }); tell("empresa", `${getSnapshot().worker.name} não conseguiu entrar`, byId(id), "Conte o que aconteceu."); };
/** A loja confirma (ok) ou discorda; se discordar, vai para revisão. */
const answerDeniedNow = (id, who, ok) => { const p = mineIn(id, who); editPerson(id, who, { denied: { ...p.denied, stage: ok ? "certa" : "revisao" } }); if (ok) refund(id, costs(byId(id)), "Entrada não liberada", boss()); if (who === ME) tell("voce", ok ? "A loja confirmou que você veio" : "A loja discordou", byId(id), ok ? "Não conta como falta." : "O caso foi para revisão."); };
/** Outra missão da pessoa que bate com o tempo a mais. A loja só fica sabendo que não dá: nunca qual é, onde ou a que horas. */
const busyAfter = (id, who, hours) => {
  const m = byId(id), more = { ...m, start: m.start + m.hours, hours, ...(m.startsAt && { startsAt: new Date(Date.parse(m.startsAt) + m.hours * 36e5).toISOString() }) };
  return getSnapshot().missions.find((x) => x.id !== id && !x.canceled && overlaps(x, more) && x.people.some((p) => p.id === who && ["reservada", "confirmada", "presente"].includes(p.status)));
};
const unavailable = () => Object.assign(new Error("A pessoa não tem disponibilidade neste horário."), { code: "sem-disponibilidade", status: 422 });
/** Hora extra: a loja pede, a pessoa decide. */
/** O tempo a mais bate com um curso presencial da pessoa. Para a loja, é a mesma recusa. */
const inClass = (id, who, hours) => { const m = byId(id); return who === ME && !!classAt({ ...m, hours: m.hours + hours }, workerStore.get().turmas); };
const offerExtraNow = (id, who, hours) => { if (busyAfter(id, who, hours) || inClass(id, who, hours)) throw unavailable(); editPerson(id, who, { extra: { hours, stage: "pedida" } }); if (who === ME) tell("voce", "A loja pediu mais tempo", byId(id), "Você decide se fica."); };
const answerExtraNow = (id, ok, who = ME) => {
  const { extra, name } = mineIn(id, who);
  // Pode ter reservado outra missão depois do pedido.
  const other = ok && busyAfter(id, who, extra.hours);
  if (other) throw who === ME ? Object.assign(new Error(`Você já tem uma missão neste horário: ${role(other.role).name}, ${time(other)}. Para ficar mais, cancele a outra antes.`), { code: "horario-ocupado", status: 422 }) : unavailable();
  if (ok && who === ME) noClass({ ...byId(id), hours: byId(id).hours + extra.hours }, "Para ficar mais, cancele a inscrição antes.");
  editPerson(id, who, { extra: { ...extra, stage: ok ? "aceita" : "recusada" } });
  if (ok) refund(id, cents(costs(byId(id)) - costFor(byId(id), byId(id).hours + extra.hours)), "Hora extra", "", cents(-extra.hours * byId(id).rate));
  tell("empresa", `${name} ${ok ? "aceitou ficar" : "não pode ficar"}`, byId(id), "");
};
/** A loja libera a entrada ou a saída quando o código não funciona. */
const letInNow = (id, who) => { editPerson(id, who, { status: "presente", in: nowAt(byId(id)), byStore: true }); if (who === ME) tell("voce", "A loja liberou sua entrada", byId(id), "Boa missão!"); };
const letOutNow = (id, who) => { editPerson(id, who, { status: "finalizada", out: nowAt(byId(id)), byStore: true }); if (who === ME) tell("voce", "A loja registrou sua saída", byId(id), ""); };
/** Terminou sem check-in, mas a pessoa veio: a loja informa os horários e a conta fecha. */
const fillHoursNow = (id, who, from, to, outDay) => { 
  const m = byId(id);
  const p = mineIn(id, who);
  const { came, left } = readReport(m, p, { from, to, outDay });
  editPerson(id, who, { in: came, out: left, byStore: true });
  settle(id, workedHours(m, { ...p, in: came, out: left }), who, boss());
  if (who === ME) tell("voce", "A loja informou seus horários", m, "O valor entra no próximo Pix."); };
/** A loja discorda do tempo registrado: a pessoa aceita ou pede revisão. from e to: "08:10". */
const proposeHoursNow = (id, who, from, to, text = "", outDay = undefined) => {
  const m = byId(id);
  const p = mineIn(id, who);
  const over = outDay && { outDay }, end = p.out ?? m.start + agreed(m, p);
  const [a, b] = [clock(p.in == null ? m.start : Math.max(p.in, m.start)), clock(end)];
  editPerson(id, who, { status: "analise", issue: { kind: "horario", from: a, to: b, ...withDay(m, p, end), hours: workedHours(m, p), reason: "loja", text, on: today(), stage: "outro", offer: { hours: readReport(m, p, { from, to, outDay }).span, from, to, ...over } } });
  if (who === ME) tell("voce", "A loja informou outro horário", m, "Veja e responda.");
};

/** Demonstração: a equipe do Ponto União desligou uma função. As missões que já existem continuam. */
export const DEMO_OFF = "limpeza";
export const demoRoleOff = (on) => { const s = getSnapshot(); save({ ...s, company: { ...s.company, closed: on ? [DEMO_OFF] : [] } }); };
/** Demonstração: uma pessoa que já trabalhou aqui excluiu a conta. O nome e a foto somem; as missões ficam. */
const LEFT = "p9";
export const personLeft = ({ missions }) => missions.some((m) => m.people.some((p) => p.gone));
export const demoPersonLeft = (on) => { const s = getSnapshot(); save({ ...s, missions: s.missions.map((m) => ({ ...m, people: m.people.map((p) => (p.id === LEFT ? { ...p, name: on ? "Conta excluída" : NAMES[9], gone: on } : p)) })) }); };

/* Empresa: pessoas e saldo */
const flip = (list = [], id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
const toggleFavoriteNow = (who) => { const s = getSnapshot(); save({ ...s, company: { ...s.company, favorites: flip(s.company.favorites, who) } }); };
/** Quem é bloqueado não vê mais as missões da empresa. As já reservadas continuam valendo. */
const toggleBlockNow = (who) => {
  const s = getSnapshot();
  const blocked = flip(s.company.blocked, who);
  save({ ...s, company: { ...s.company, blocked, favorites: (s.company.favorites || []).filter((x) => x !== who || !blocked.includes(who)) }, missions: s.missions.map((m) => (m.company === "modelo" ? { ...m, barred: blocked } : m)) });
};
async function topUpNow(unit, value, method, by, kind = "recarga") { await wait(700); const s = getSnapshot(); save({ ...s, company: moved(s.company, unit, value, kind, by, method) }); }

/** O que se sabe de uma pessoa, para o perfil que a empresa abre. Os números das pessoas de exemplo são inventados, mas fixos. */
function personCardNow(id, name) {
  const card = readCard(id, name);
  // Quem já foi avaliado por esta empresa veio pelo menos aquelas vezes.
  return { ...card, here: Math.max(card.here, card.reviews.filter((r) => r.place === "Mercado Modelo").length) };
}
function readCard(id, name) {
  const s = getSnapshot();
  const here = s.missions.filter((m) => m.company === "modelo" && m.people.some((p) => p.id === id && ["finalizada", "analise"].includes(p.status))).length; // a mesma conta da lista de pessoas
  if (id === ME) return { id, name: s.worker.name, rating: s.worker.rating, done: s.worker.done, here, trainings: s.worker.trainings, presence: null, reviews: reviewsNow(s) };
  const n = Number(id.replace(/\D/g, "")) || 0;
  const done = Math.max(6 + ((n * 7) % 40), here); // ninguém fez mais missões aqui do que no total
  return {
    id, name, here, done, rating: [4.9, 4.7, 4.5, 4.8, 4.2][n % 5], presence: [100, 97, 94, 100, 91][n % 5], trainings: [["caixa"], ["seguranca"], ["caixa", "atendimento"], []][n % 4],
    reviews: Array.from({ length: Math.min(done, 14) }, (_, i) => ({ id: `${id}-${i}`, role: OLD[(n + i) % OLD.length], place: i % 3 || i / 3 >= here ? "Empório Exemplo" : "Mercado Modelo", date: addDays(today(), -5 * (i + 1) - n), stars: STARS[(n + i) % STARS.length], text: WORDS[(n + i) % WORDS.length] })),
  };
}

/* Valor retido para análise. holds: { id, key, value, reason, on, stage: "analise" | "contestado" | "liberado", text } */
const appealHoldNow = (id, text) => { const s = getSnapshot(); save({ ...s, holds: s.holds.map((h) => (h.id === id ? { ...h, stage: "contestado", text } : h)) }); };
const holdEvent = (h, title, text) => ({ id: `e${Date.now()}-${serial++}`, to: "voce", must: true, title, text: `${role(h.role).name}, ${h.place}, ${dayShort(h.date)}. ${text}`, at: stampNow() });
export const releaseHold = (id) => {
  const s = getSnapshot();
  const h = s.holds.find((x) => x.id === id);
  save({ ...s, holds: s.holds.map((x) => (x.id === id ? { ...x, stage: "liberado", freed: today() } : x)), events: [holdEvent(h, "Valor liberado", "Ele volta para o próximo Pix."), ...(s.events || [])] });
};

/* Atalhos da demonstração: mexem no relógio da missão, nunca nas regras. */
/** A missão da pessoa começa agora, para testar o check-in. */
export const demoArrive = (id) => editMission(id, (m) => { const d = new Date(); return { date: iso(d), start: Math.floor((d.getHours() + d.getMinutes() / 60) * 4) / 4, people: m.people.map((p) => (p.id === ME ? { ...p, status: "confirmada" } : p)) }; });
/** O tempo da missão passa, para testar o check-out no horário. */
export const demoFinish = (id) => editMission(id, (m) => {
  const mine = m.people.find((p) => p.id === ME);
  const d = new Date(Date.now() - agreed(m, mine) * 36e5);
  const start = d.getHours() + d.getMinutes() / 60;
  return { date: iso(d), start, people: m.people.map((p) => (p.id === ME ? { ...p, in: start } : p)) };
});
/** Retém um valor confirmado do próximo Pix. */
export function demoHold() {
  const s = getSnapshot();
  const item = s.next.items[0];
  if (!item || (s.holds || []).some((h) => h.stage !== "liberado")) return;
  const hold = { id: `h${Date.now()}`, key: `${item.date}-${item.role}-${item.place}`, role: item.role, place: item.place, date: item.date, value: item.pay, reason: "O check-in foi feito longe da loja.", on: today(), stage: "analise", text: "" };
  save({ ...s, holds: [hold, ...(s.holds || [])], events: [holdEvent(hold, "Valor em análise", "Veja o motivo em Ganhos."), ...(s.events || [])] });
}

/* Valem também sem internet: entram na fila de envio (lib/outbox.js). As outras pedem conexão na tela. */
const off = (name, run) => link(name, queued(name, run));
export const confirmPresence = off("confirmPresence", confirmPresenceNow);
export const checkIn = off("checkIn", checkInNow);
/** spot: { latitude, longitude, precisao }. Na demonstração, fica na própria pessoa. */
export const shareWhere = link("shareWhere", (id, spot) => { editPerson(id, ME, { spot }); return { seguir: true }; });
export const checkOut = off("checkOut", checkOutNow);
export const checkInManual = off("checkInManual", checkInManualNow);
export const reportHours = off("reportHours", reportHoursNow);
export const settleIssue = off("settleIssue", settleIssueNow);
export const acceptOffer = off("acceptOffer", acceptOfferNow);
export const askReview = off("askReview", askReviewNow);
export const rateStore = off("rateStore", rateStoreNow);
export const finishTraining = off("finishTraining", finishTrainingNow);
export const justify = off("justify", justifyNow);
export const confirmHours = off("confirmHours", confirmHoursNow);
export const markAbsent = off("markAbsent", markAbsentNow);
export const undoAbsent = off("undoAbsent", undoAbsentNow);
export const ratePerson = off("ratePerson", ratePersonNow);
export const warnLate = off("warnLate", warnLateNow);
export const reportDenied = off("reportDenied", reportDeniedNow);
export const answerDenied = off("answerDenied", answerDeniedNow);
export const offerExtra = off("offerExtra", offerExtraNow);
export const answerExtra = off("answerExtra", answerExtraNow);
export const storeDisagrees = off("storeDisagrees", storeDisagreesNow);
export const letIn = off("letIn", letInNow);
export const letOut = off("letOut", letOutNow);
export const fillHours = off("fillHours", fillHoursNow);
export const proposeHours = off("proposeHours", proposeHoursNow);
export const toggleFavorite = off("toggleFavorite", toggleFavoriteNow);
export const toggleBlock = off("toggleBlock", toggleBlockNow);
export const appealHold = off("appealHold", appealHoldNow);

/* Só com internet: a resposta depende do que os outros fizeram. */
export const reserve = link("reserve", reserveNow);
export const cancelReservation = link("cancelReservation", cancelReservationNow);
export const checkCode = link("checkCode", checkCodeNow);
export const advance = link("advance", advanceNow);
export const publish = link("publish", publishNow);
export const editDetails = link("editDetails", editDetailsNow);
export const cancelMission = link("cancelMission", cancelMissionNow);
export const payBill = link("payBill", payBillNow);
export const topUp = link("topUp", topUpNow);

/* O que a demonstração inventa e a API guarda à parte. */
export const reviews = linkRead("reviews", reviewsNow, () => []);
export const companyReviews = linkRead("companyReviews", companyReviewsNow, () => []);
export const personCard = linkRead("personCard", personCardNow, (id, name) => ({ id, name, rating: 0, done: 0, here: 0, trainings: [], presence: null, reviews: [] }));
