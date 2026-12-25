/**
 * Missões, ganhos e faturas. Enquanto a API não existe, tudo fica neste
 * aparelho (localStorage) com dados de exemplo. As áreas do autônomo e da
 * empresa leem o mesmo lugar: o que uma faz aparece na outra, mesmo em outra aba.
 *
 * As telas só usam as funções exportadas; ligar a API muda apenas este arquivo.
 */
import { addDays, agreed, between, clock, dayShort, hoursUntil, iso, monthKey, nowAt, parse, pay, role, time, toHours, today, workedHours } from "@/lib/missions";
import { ABSENCE_WINDOW, CONFIRM_FROM, CONFIRM_UNTIL, PAUSE_DAYS } from "@/lib/rules";
import { queued } from "@/lib/outbox";
import { qualifies } from "@/lib/worker";
import { companyStore } from "@/services/settings";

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
    by: unit === "Vila Nova" ? "Rui Tavares" : "Sônia Prates", at: `${addDays(date, -3)}T${unit === "Vila Nova" ? "15:40" : "09:15"}`, batch: `s${n}`, ...extra,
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
        { id: "v3", unit: "Vila Nova", kind: "estorno", value: 216, by: "Rui Tavares", at: `${d(-6)}T10:05`, text: "Missão cancelada", detail: `Reposição, ${dayShort(d(-6))}` },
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
      make("hortifruti", "Centro", d(-5), 6, 5, 2, [person(8, "finalizada", { hoursOk: true, rating: 4 }), person(0, "falta", { was: "confirmada" })]),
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
export const rateWith = (roleId, bonus = 0) => cents(role(roleId).rate * (1 + bonus / 100));
let serial = 0;
const event = (to, title, m, text = "") => ({ id: `e${Date.now()}-${serial++}`, to, title, text: `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}.${text ? ` ${text}` : ""}`, mission: m.id, at: stampNow() });
/** Movimento no saldo de uma unidade. kind: recarga, missao ou estorno. */
const moved = (company, unit, value, kind, by, text, m) => ({
  ...company, wallet: { ...company.wallet, [unit]: cents((company.wallet?.[unit] || 0) + value) },
  moves: [{ id: `v${Date.now()}-${serial++}`, unit, kind, value: cents(value), by, at: stampNow(), text, ...(m && { mission: m.id, detail: `${role(m.role).name}, ${dayShort(m.date)}` }) }, ...(company.moves || [])],
});
function sweep(s) {
  let { company } = s;
  const events = [];
  let touched = false;
  const missions = s.missions.map((m) => {
    if (m.canceled) return m;
    let next = m;
    const gone = hoursUntil(m) < CONFIRM_UNTIL ? m.people.filter((p) => p.status === "reservada") : [];
    if (gone.length) {
      next = { ...m, people: m.people.filter((p) => p.status !== "reservada"), lost: [...(m.lost || []), ...gone.map((p) => p.id)] };
      gone.forEach((p) => {
        if (p.id === ME) events.push(event("voce", "Você perdeu o lugar", m, "Faltou confirmar a presença até 2 horas antes. Não conta como falta."));
        if (m.company === "modelo") events.push(event("empresa", `${p.name} não confirmou`, m, "O lugar voltou para a lista de vagas."));
      });
    }
    if (m.prepaid && !m.settled && hoursUntil(m) + m.hours < 0) {
      const empty = next.seats - next.people.length;
      if (empty > 0) company = moved(company, m.unit, empty * pay(m), "estorno", "", "Vagas não ocupadas", m);
      next = { ...next, settled: true };
    }
    touched ||= next !== m;
    return next;
  });
  return touched ? { ...s, company, missions, events: [...events, ...(s.events || [])] } : s;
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
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  subs.forEach((fn) => fn());
};

export function getSnapshot() {
  if (!state) {
    state = read();
    if (!state) { state = seed(); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
  }
  return state;
}
/** O relógio também muda os dados: confirmação que venceu, sobra de missão paga antes. */
const tick = () => { const s = getSnapshot(); const next = sweep(s); if (next !== s) save(next); };
let clockwork;
const onStorage = (e) => {
  if (e.key !== KEY) return;
  state = read() || state;
  subs.forEach((fn) => fn());
};
export function subscribe(fn) {
  if (!subs.size) { window.addEventListener("storage", onStorage); clockwork = setInterval(tick, 20000); }
  subs.add(fn);
  return () => { subs.delete(fn); if (!subs.size) { window.removeEventListener("storage", onStorage); clearInterval(clockwork); } };
}

const editMission = (id, change) => save({ ...getSnapshot(), missions: getSnapshot().missions.map((m) => (m.id === id ? { ...m, ...change(m) } : m)) });
const byId = (id) => getSnapshot().missions.find((m) => m.id === id);
/** Aviso no sino da outra parte. to: "voce" ou "empresa". */
const tell = (to, title, m, text) => save({ ...getSnapshot(), events: [event(to, title, m, text), ...(getSnapshot().events || [])] });
/** Devolve (ou cobra, se negativo) o saldo da unidade. Só vale para missão paga antes. */
function refund(id, value, text, by = "") {
  const s = getSnapshot();
  const m = byId(id);
  if (m.prepaid && value) save({ ...s, company: moved(s.company, m.unit, value, value > 0 ? "estorno" : "missao", by, text, m) });
}
/** Quem está usando a conta da empresa, para o extrato dizer quem mexeu no saldo. */
const boss = () => { const c = companyStore.get(); return (c.gestores.find((g) => g.id === c.quem) || c.gestores[0])?.nome || ""; };
const editPerson = (id, who, change) => editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, ...change } : p)) }));

/* Autônomo */
export { PAUSE_DAYS };
export const pauseOf = ({ pause }) => (pause && pause.until > today() ? pause : null);
/** Demonstração: registra uma falta de exemplo e suspende as reservas. */
export function demoPause() {
  const s = getSnapshot();
  if (pauseOf(s)) return;
  const day = addDays(today(), -1);
  const missed = {
    id: "falta", role: "estoque", company: "outra", place: "Empório Exemplo", unit: "", km: 2.6, date: day, start: 13, hours: 4, seats: 2,
    rate: role("estoque").rate, notes: "", code: code(), people: [{ id: ME, name: s.worker.name, status: "falta", hoursOk: false, rating: 0 }],
  };
  save({ ...s, missions: [...s.missions.filter((m) => m.id !== "falta"), missed], pause: { mission: "falta", on: day, until: addDays(day, PAUSE_DAYS[0] + 1), appeal: null } });
}
/** Demonstração: a loja aceitou a justificativa; a falta e a suspensão somem. */
export function endPause() {
  const s = getSnapshot();
  const id = s.pause?.mission;
  save({ ...s, missions: s.missions.filter((m) => m.id !== "falta").map((m) => (m.id === id ? { ...m, people: m.people.filter((p) => p.id !== ME) } : m)), pause: null });
}
/** appeal: { reason, text, on } ou null para retirar. Justificar de novo apaga a recusa anterior. */
const justifyNow = (appeal) => { const { denied, ...pause } = getSnapshot().pause; save({ ...getSnapshot(), pause: { ...pause, ...(!appeal && denied && { denied }), appeal } }); };
/** Demonstração: a equipe não aceitou a justificativa. A suspensão continua, com o motivo. */
export function denyAppeal() {
  const s = getSnapshot();
  if (!s.pause?.appeal) return;
  const denied = { ...s.pause.appeal, motivo: "A loja mostrou que ninguém avisou antes do início. Este motivo é um exemplo.", em: today() };
  save({ ...s, pause: { ...s.pause, appeal: null, denied }, events: [{ id: `e${Date.now()}-${serial++}`, to: "voce", title: "Sua justificativa não foi aceita", text: "Veja o motivo na sua suspensão.", at: stampNow() }, ...(s.events || [])] });
}

export function reserve(id) {
  if (pauseOf(getSnapshot())) return;
  editMission(id, (m) => {
    if (m.canceled || hoursUntil(m) <= 0 || !qualifies(m, getSnapshot()) || m.barred?.includes(ME) || m.people.length >= m.seats || m.people.some((p) => p.id === ME)) return {};
    return { people: [...m.people, { id: ME, name: getSnapshot().worker.name, status: hoursUntil(m) < CONFIRM_FROM ? "confirmada" : "reservada", hoursOk: false, rating: 0 }] };
  });
}
export function cancelReservation(id) {
  const s = getSnapshot();
  const m = s.missions.find((x) => x.id === id);
  save({ ...s, cancels: [{ role: m.role, place: m.place, date: m.date, on: today() }, ...(s.cancels || [])] });
  editMission(id, (x) => ({ people: x.people.filter((p) => p.id !== ME) }));
  if (m.company === "modelo") tell("empresa", `${s.worker.name} cancelou`, m, "O lugar voltou para a lista de vagas.");
}
const STARS = [5, 5, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5];
const WORDS = ["Chegou no horário e deixou tudo organizado.", "Entendeu rápido o que precisava ser feito.", "Bom trabalho. Só faltou avisar na saída.", "Muita atenção com os clientes.", "Ajudou a equipe sem ninguém pedir.", "Trabalho rápido e cuidadoso.", "Seguiu tudo o que foi combinado.", "Foi bem. Pode conferir melhor as validades.", "Já pode voltar!"];
const OLD = ["caixa", "reposicao", "estoque", "limpeza"];
/** Avaliações de exemplo: as missões pagas e, antes delas, outras até o total de missões feitas. */
export function reviews({ paid, worker }) {
  const items = paid.flatMap((w) => w.items).sort((a, b) => b.date.localeCompare(a.date));
  const first = items.at(-1);
  const older = Array.from({ length: Math.max(0, worker.done - items.length) }, (_, n) => ({ role: OLD[n % OLD.length], place: first.place, date: addDays(first.date, -4 * (n + 1)) }));
  return [...items, ...older]
  .map((i, n) => ({ id: `${i.date}-${i.role}`, role: i.role, place: i.place, date: i.date, stars: STARS[n % STARS.length], text: WORDS[n % WORDS.length] }));
}
/** O que quem trabalhou achou da empresa: exemplos e, antes deles, as notas dadas neste aparelho. */
export function companyReviews({ missions, day }) {
  if (!missions.some((m) => m.company === "modelo" && m.date < day && m.people.length)) return []; // ninguém trabalhou ainda
  const mine = missions.filter((m) => m.company === "modelo").flatMap((m) => m.people.filter((p) => p.storeRating > 0).map((p) => ({ id: `${m.id}-${p.id}`, who: p.id, name: p.name, role: m.role, date: m.date, stars: p.storeRating, text: p.storeText })));
  const samples = [["caixa", 4, 5, "Me explicaram tudo na chegada. Equipe tranquila."], ["reposicao", 7, 4, "Bom lugar. Demorou um pouco para liberarem a entrada."], ["estoque", 9, 5, "Tudo organizado e com água à disposição."], ["limpeza", 12, 5, "Material separado e horário respeitado."], ["pedidos", 15, 3, "Fiquei sem saber com quem falar no começo."], ["caixa", 18, 5, "Fui bem recebido e saí no horário certo."], ["reposicao", 22, 5, "Voltaria com certeza."], ["estoque", 26, 4, "Muito peso, mas a equipe ajudou."]]
    .map(([r, back, stars, text], i) => ({ id: `e${i}`, name: NAMES[(i * 5 + 1) % NAMES.length], role: r, date: addDays(day, -back), stars, text }));
  return [...mine, ...samples];
}
async function confirmPresenceNow(id) { await wait(700); editPerson(id, ME, { status: "confirmada" }); }
export async function checkCode(id, typed) {
  await wait(700);
  if (getSnapshot().missions.find((m) => m.id === id).code !== typed) throw Object.assign(new Error("Código incorreto. Confira com a loja."), { code: "codigo", status: 400 });
}
const checkInNow = (id) => editPerson(id, ME, { status: "presente", in: nowAt(byId(id)) });
const checkOutNow = (id) => editPerson(id, ME, { status: "finalizada", out: nowAt(byId(id)) });
/** Chegou sem código: vale o horário de agora, e a missão passa por análise no fim. */
const checkInManualNow = (id) => editPerson(id, ME, { status: "presente", manual: true, in: nowAt(byId(id)) });

/* Missão sem check-in ou check-out. issue: { kind, from, to, hours, reason, text, on, stage, offer } */
async function reportHoursNow(id, report) { await wait(800); editPerson(id, ME, { status: "analise", issue: { ...report, on: today(), stage: "loja" } }); }
const mineIn = (id, who = ME) => getSnapshot().missions.find((m) => m.id === id).people.find((p) => p.id === who);
/** Fecha a conta de uma pessoa: o valor fica gravado, e a sobra volta se a missão foi paga antes. */
const settle = (id, hours, who = ME, by = "") => {
  const m = byId(id);
  const value = cents(hours * m.rate);
  editPerson(id, who, { status: "finalizada", hoursOk: true, value });
  refund(id, cents(agreed(m, m.people.find((p) => p.id === who)) * m.rate - value), "Horas não trabalhadas", by);
};
const settleIssueNow = (id, who = ME) => settle(id, mineIn(id, who).issue.hours, who);
const acceptOfferNow = (id, who = ME) => settle(id, mineIn(id, who).issue.offer.hours, who);
const askReviewNow = (id, who = ME) => editPerson(id, who, { issue: { ...mineIn(id, who).issue, stage: "revisao" } });
/** A loja informa outro horário de saída. Sem horário (demonstração), a metade do tempo. */
function storeDisagreesNow(id, to, who = ME) {
  const { issue } = mineIn(id, who);
  const hours = to ? between(issue.from, to) : issue.hours / 2;
  editPerson(id, who, { issue: { ...issue, stage: "outro", offer: { hours, to: clock(toHours(issue.from) + hours) } } });
}
/** Demonstração: a equipe do Ponto União decide a revisão. result: "pessoa" ou "loja". */
export function teamDecides(id, result) {
  const { issue } = mineIn(id);
  const hours = result === "pessoa" ? issue.hours : issue.offer.hours;
  settle(id, hours);
  editPerson(id, ME, { issue: { ...issue, decisao: { resultado: result, motivo: "Conferimos os registros dos dois lados. Este motivo é um exemplo.", hours } } });
}
/** Demonstração: a equipe decide a entrada negada. Contra a pessoa, vira falta. */
export function teamDecidesDenied(id, ok) {
  const { denied } = mineIn(id);
  if (!ok) markAbsentNow(id, ME);
  editPerson(id, ME, { denied: { ...denied, stage: ok ? "certa" : "revisao", decisao: { resultado: ok ? "certa" : "falta", motivo: "Ouvimos você e a loja. Este motivo é um exemplo." } } });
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
/** Demonstração: o CEP da pessoa ainda não foi localizado, então nenhuma vaga diz a distância. */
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
/** Taxa para receber antes. O cliente ainda vai definir; zero até lá. */
export const advanceFee = () => 0;
/** items: ganhos já confirmados que a pessoa quer receber agora. */
export function advance(items) {
  const s = getSnapshot();
  const sum = items.reduce((t, i) => t + i.pay, 0);
  const pix = { id: `a${Date.now()}`, date: today(), week: s.next.date, fee: advanceFee(sum), items };
  save({ ...s, falhou: null, advances: [...(s.advances || []), pix] });
  return pix;
}
function finishTrainingNow(roleId) {
  const s = getSnapshot();
  save({ ...s, worker: { ...s.worker, trainings: [...new Set([...s.worker.trainings, roleId])] } });
}

/* Empresa */
/**
 * needs: { rating, trainings, seal } ou null; perks: ids de PERKS; bonus: % sobre a hora; by: nome de quem publicou;
 * address: rua da unidade; prepaid: debita do saldo da unidade (lança erro se não der).
 */
export async function publish({ roleId, unit, days, start, hours, seats, notes, needs = null, perks = [], bonus = 0, by = "", address = "", prepaid = false }) {
  await wait(900);
  const s = getSnapshot();
  const stamp = Date.now();
  const rate = rateWith(roleId, bonus);
  const total = cents(rate * hours * seats * days.length);
  if (prepaid && total > (s.company.wallet?.[unit] || 0)) throw Object.assign(new Error("O saldo desta unidade não cobre a missão."), { code: "saldo-insuficiente", status: 422 });
  const list = days.map((date, i) => ({
    needs, perks, bonus, by, at: stampNow(), batch: `n${stamp}`, address, prepaid, barred: s.company.blocked || [],
    id: `n${stamp}-${i}`, role: roleId, company: "modelo", place: s.company.name, unit, km: unit === "Centro" ? 1.2 : 3.4,
    date, start, hours, seats, rate, notes, code: code(), people: [],
  }));
  const now = getSnapshot();
  save({ ...now, missions: [...now.missions, ...list], company: prepaid ? moved(now.company, unit, -total, "missao", by, `${list.length} ${list.length === 1 ? "missão publicada" : "missões publicadas"}`) : now.company });
  return list.map((m) => m.id);
}
/** Demonstração: pessoas de exemplo aceitam aos poucos e sobra uma vaga para testar. */
export function simulateArrivals(id) {
  const m = getSnapshot().missions.find((x) => x.id === id);
  const first = Math.floor(Math.random() * NAMES.length);
  const timers = Array.from({ length: Math.min(m.seats - 1, NAMES.length) }, (_, i) => setTimeout(() => {
    editMission(id, (x) => (x.canceled || x.people.length >= x.seats ? {} : { people: [...x.people, person(first + i, hoursUntil(x) < CONFIRM_FROM ? "confirmada" : "reservada")] }));
  }, 1500 + i * 900));
  return () => timers.forEach(clearTimeout);
}
/** Só o que não muda o combinado com quem já reservou. */
export async function editDetails(id, { seats, notes }) { await wait(600); const m = byId(id); refund(id, cents((m.seats - seats) * pay(m)), seats < m.seats ? "Vagas retiradas" : "Vagas a mais", boss()); editMission(id, () => ({ seats, notes })); }
/** Troca partes dos dados de exemplo; quem usa são os outros arquivos de services/. */
export const editData = (change) => { const s = getSnapshot(); save({ ...s, ...change(s) }); };
/** Muda só os dados da empresa. É por aqui que services/billing.js grava cobranças, recargas e contestações. */
export const editCompany = (change) => { const s = getSnapshot(); save({ ...s, company: { ...s.company, ...change(s.company) } }); };
/** Demonstração: o pagamento cai na hora. method: "Pix" ou "Boleto". */
export function payBill(id, method) {
  const s = getSnapshot();
  save({ ...s, company: { ...s.company, invoices: s.company.invoices.map((f) => (f.id === id ? { ...f, status: "Paga", paidOn: today(), method, cobranca: null } : f)) } });
}
export const cancelMission = (id) => { const m = byId(id); refund(id, cents(pay(m) * m.seats), "Missão cancelada", boss()); editMission(id, () => ({ canceled: true, settled: true })); };
/** Confirma o que o check-in e o check-out registraram. */
const confirmHoursNow = (id, who) => { const m = byId(id); settle(id, workedHours(m, m.people.find((p) => p.id === who)), who, boss()); };
/** Guarda a situação anterior, para a loja poder desfazer. */
const markAbsentNow = (id, who) => {
  editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, status: "falta", was: p.status } : p)) }));
  const m = byId(id);
  refund(id, pay(m), "Falta", boss());
  if (who !== ME) return;
  // A suspensão cresce com as faltas dos últimos 30 dias.
  const from = addDays(today(), -ABSENCE_WINDOW);
  const n = getSnapshot().missions.filter((x) => x.date >= from && x.people.some((p) => p.id === ME && p.status === "falta")).length;
  const days = PAUSE_DAYS[Math.min(n, PAUSE_DAYS.length) - 1];
  save({ ...getSnapshot(), pause: { mission: id, on: today(), until: addDays(today(), days), appeal: null } });
  tell("voce", "A loja registrou sua falta", m, `Suas reservas ficam suspensas por ${days} dias. Você pode justificar.`);
};
const undoAbsentNow = (id, who) => {
  editMission(id, (m) => ({ people: m.people.map((p) => (p.id === who ? { ...p, status: p.was || "confirmada", was: undefined } : p)) }));
  const m = byId(id);
  refund(id, -pay(m), "Falta desfeita", boss());
  if (who === ME && getSnapshot().pause?.mission === id) { save({ ...getSnapshot(), pause: null }); tell("voce", "A loja desfez a falta", m, "Suas reservas foram liberadas."); }
};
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
  if (open) reserve(open.id);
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
const answerDeniedNow = (id, who, ok) => { const p = mineIn(id, who); editPerson(id, who, { denied: { ...p.denied, stage: ok ? "certa" : "revisao" } }); if (ok) refund(id, pay(byId(id)), "Entrada não liberada", boss()); if (who === ME) tell("voce", ok ? "A loja confirmou que você veio" : "A loja discordou", byId(id), ok ? "Não conta como falta." : "O caso foi para revisão."); };
/** Hora extra: a loja pede, a pessoa decide. */
const offerExtraNow = (id, who, hours) => { editPerson(id, who, { extra: { hours, stage: "pedida" } }); if (who === ME) tell("voce", "A loja pediu mais tempo", byId(id), "Você decide se fica."); };
const answerExtraNow = (id, ok, who = ME) => {
  const { extra, name } = mineIn(id, who);
  editPerson(id, who, { extra: { ...extra, stage: ok ? "aceita" : "recusada" } });
  if (ok) refund(id, -cents(extra.hours * byId(id).rate), "Hora extra");
  tell("empresa", `${name} ${ok ? "aceitou ficar" : "não pode ficar"}`, byId(id), "");
};
/** A loja libera a entrada ou a saída quando o código não funciona. */
const letInNow = (id, who) => { editPerson(id, who, { status: "presente", in: nowAt(byId(id)), byStore: true }); if (who === ME) tell("voce", "A loja liberou sua entrada", byId(id), "Boa missão!"); };
const letOutNow = (id, who) => { editPerson(id, who, { status: "finalizada", out: nowAt(byId(id)), byStore: true }); if (who === ME) tell("voce", "A loja registrou sua saída", byId(id), ""); };
/** Terminou sem check-in, mas a pessoa veio: a loja informa os horários e a conta fecha. */
const fillHoursNow = (id, who, from, to) => { 
  const m = byId(id);
  const p = mineIn(id, who);
  // Depois da meia-noite, a chegada conta como dia seguinte.
  const start = toHours(from) + (toHours(from) < m.start - 12 ? 24 : 0);
  editPerson(id, who, { in: start, out: start + between(from, to), byStore: true });
  settle(id, workedHours(m, { ...p, in: start, out: start + between(from, to) }), who, boss());
  if (who === ME) tell("voce", "A loja informou seus horários", m, "O valor entra no próximo Pix."); };
/** A loja discorda do tempo registrado: a pessoa aceita ou pede revisão. from e to: "08:10". */
const proposeHoursNow = (id, who, from, to, text = "") => {
  const m = byId(id);
  const p = mineIn(id, who);
  const [a, b] = [clock(p.in == null ? m.start : Math.max(p.in, m.start)), clock(p.out ?? m.start + agreed(m, p))];
  editPerson(id, who, { status: "analise", issue: { kind: "horario", from: a, to: b, hours: workedHours(m, p), reason: "loja", text, on: today(), stage: "outro", offer: { hours: between(from, to), from, to } } });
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
export async function topUp(unit, value, method, by, kind = "recarga") { await wait(700); const s = getSnapshot(); save({ ...s, company: moved(s.company, unit, value, kind, by, method) }); }

/** O que se sabe de uma pessoa, para o perfil que a empresa abre. Os números das pessoas de exemplo são inventados, mas fixos. */
export function personCard(id, name) {
  const card = readCard(id, name);
  // Quem já foi avaliado por esta empresa veio pelo menos aquelas vezes.
  return { ...card, here: Math.max(card.here, card.reviews.filter((r) => r.place === "Mercado Modelo").length) };
}
function readCard(id, name) {
  const s = getSnapshot();
  const here = s.missions.filter((m) => m.company === "modelo" && m.people.some((p) => p.id === id && p.status === "finalizada")).length;
  if (id === ME) return { id, name: s.worker.name, rating: s.worker.rating, done: s.worker.done, here, trainings: s.worker.trainings, presence: null, reviews: reviews(s) };
  const n = Number(id.replace(/\D/g, "")) || 0;
  const done = 6 + ((n * 7) % 40);
  return {
    id, name, here, done, rating: [4.9, 4.7, 4.5, 4.8, 4.2][n % 5], presence: [100, 97, 94, 100, 91][n % 5], trainings: [["caixa"], ["seguranca"], ["caixa", "atendimento"], []][n % 4],
    reviews: Array.from({ length: Math.min(done, 14) }, (_, i) => ({ id: `${id}-${i}`, role: OLD[(n + i) % OLD.length], place: i % 3 ? "Empório Exemplo" : "Mercado Modelo", date: addDays(today(), -5 * (i + 1) - n), stars: STARS[(n + i) % STARS.length], text: WORDS[(n + i) % WORDS.length] })),
  };
}

/* Valor retido para análise. holds: { id, key, value, reason, on, stage: "analise" | "contestado" | "liberado", text } */
const appealHoldNow = (id, text) => { const s = getSnapshot(); save({ ...s, holds: s.holds.map((h) => (h.id === id ? { ...h, stage: "contestado", text } : h)) }); };
const holdEvent = (h, title, text) => ({ id: `e${Date.now()}-${serial++}`, to: "voce", title, text: `${role(h.role).name}, ${h.place}, ${dayShort(h.date)}. ${text}`, at: stampNow() });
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
export const confirmPresence = queued("confirmPresence", confirmPresenceNow);
export const checkIn = queued("checkIn", checkInNow);
export const checkOut = queued("checkOut", checkOutNow);
export const checkInManual = queued("checkInManual", checkInManualNow);
export const reportHours = queued("reportHours", reportHoursNow);
export const settleIssue = queued("settleIssue", settleIssueNow);
export const acceptOffer = queued("acceptOffer", acceptOfferNow);
export const askReview = queued("askReview", askReviewNow);
export const rateStore = queued("rateStore", rateStoreNow);
export const finishTraining = queued("finishTraining", finishTrainingNow);
export const justify = queued("justify", justifyNow);
export const confirmHours = queued("confirmHours", confirmHoursNow);
export const markAbsent = queued("markAbsent", markAbsentNow);
export const undoAbsent = queued("undoAbsent", undoAbsentNow);
export const ratePerson = queued("ratePerson", ratePersonNow);
export const warnLate = queued("warnLate", warnLateNow);
export const reportDenied = queued("reportDenied", reportDeniedNow);
export const answerDenied = queued("answerDenied", answerDeniedNow);
export const offerExtra = queued("offerExtra", offerExtraNow);
export const answerExtra = queued("answerExtra", answerExtraNow);
export const storeDisagrees = queued("storeDisagrees", storeDisagreesNow);
export const letIn = queued("letIn", letInNow);
export const letOut = queued("letOut", letOutNow);
export const fillHours = queued("fillHours", fillHoursNow);
export const proposeHours = queued("proposeHours", proposeHoursNow);
export const toggleFavorite = queued("toggleFavorite", toggleFavoriteNow);
export const toggleBlock = queued("toggleBlock", toggleBlockNow);
export const appealHold = queued("appealHold", appealHoldNow);
