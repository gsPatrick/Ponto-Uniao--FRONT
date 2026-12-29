/** Missões, horas em desacordo, entradas negadas e faltas. Rotas: /missoes. */
import { addDays, count, today, toHours } from "@/lib/missions";
import { adminNow, apply, fail, live, liveByMinute, record, waitingOf } from "@/services/admin/store";
import { personName } from "@/services/admin/demo";
import { casesOf, endAt, inDays, nextOf, pastOf, pauseDays, startOf, todayOf } from "@/services/admin/missoes-exemplo";
import { link, linkRead } from "@/services/live/ligar";

export { pauseDays, todayOf };
const SIZE = { novo: 0, poucos: 0.12, comum: 1, muitos: 900 };
/** Como a API: só os dias com missão. */
export function movesOf(volume, now0) {
  const k = SIZE[volume], out = [];
  for (let i = 29; i > 0 && k; i -= 1) {
    const missoes = volume === "poucos" ? (i < 12 && i % 5 === 0 ? 1 : 0) : i % 13 === 4 ? 0 : Math.round((6 + ((i * 7 + 3) % 11)) * k);
    if (missoes) out.push({ dia: addDays(today(), -i), missoes, feitas: Math.round(missoes * 2.4) });
  }
  if (now0.missoes) out.push({ dia: today(), missoes: now0.missoes, feitas: now0.feitas });
  return out;
}
/** O que não muda com as ações: refeito só ao trocar de volume, de dia ou ao recomeçar. */
let seen = "", kept;
function baseOf(s) {
  const key = `${s.volume}|${s.dia}|${s.em}`;
  if (seen !== key) { const past = pastOf(s.volume, movesOf(s.volume, {})); kept = { past, next: nextOf(s.volume), ...casesOf(s.volume, s.em, past) }; seen = key; }
  return kept;
}
/** { horas, negadas, suspensoes }, com os decididos. */
const casosNowDemo = live((s) => { const b = baseOf(s); return { horas: apply("horas", b.horas), negadas: apply("negadas", b.negadas), suspensoes: apply("suspensoes", b.suspensoes) }; });
const missesNow = live((s) => apply("faltas", baseOf(s).faltas));
/** As faltas que valem, da mais nova à mais antiga: a desfeita e a justificada saem. */
const faltasNowDemo = live(() => missesNow().filter((f) => !f.feito));
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => waitingOf(casosNow());

/** Todas as missões. A situação das de hoje anda com o relógio. */
const missoesNowDemo = liveByMinute((s) => {
  const { past, next, people } = baseOf(s);
  // Quem faltou ou não entrou não conta como trabalho. Falta desfeita volta a contar.
  const caseIn = (m) => { const p = people[m.id]; if (!p) return m; const st = statusOf(m, p), away = ["falta", "justificada", "barrada", "liberada"].includes(st) ? 1 : 0; return { ...m, faltas: st === "falta" ? 1 : 0, feitas: m.seats - away, chegaram: m.seats - away }; };
  return [...todayOf(s.volume, Date.now()), ...next, ...past.map(caseIn)];
});
/** Lugares ainda abertos nas missões que não começaram. */
export const openSeats = (list) => list.reduce((t, m) => t + (m.state === "proxima" ? m.seats - m.reservadas : 0), 0);

/** Como está agora quem tem um caso nesta missão. */
function statusOf(m, p) {
  const all = casosNow(), missed = missesNow().find((f) => f.mission.id === m.id && f.conta === p.conta);
  if (missed) return missed.feito || "falta";
  if (p.tipo === "horas") return all.horas.find((x) => x.id === p.caso)?.feito ? "finalizada" : p.status;
  return p.tipo === "entrada" && all.negadas.find((x) => x.id === p.caso)?.feito ? "liberada" : p.status;
}
const STATUS = { proxima: "confirmada", acontecendo: "trabalhando", encerrada: "finalizada", cancelada: "cancelada" };
/** Onde a pessoa de exemplo está: perto da loja, há poucos minutos. */
const spotOf = (m, i) => ({ momento: m.state === "acontecendo" ? "durante" : "saida", latitude: -23.55 - (i % 7) / 1000, longitude: -46.63, km: (i % 4) / 10, em: new Date(Date.now() - (i % 9) * 60000).toISOString() });
/** A equipe de uma missão. Quem tem um caso ou não chegou vem primeiro. */
function peopleOfDemo(m) {
  const many = adminNow().volume === "muitos", first = kept?.people[m.id], out = m.semCheckin.map((p) => ({ ...p, status: "atrasada" }));
  if (first) out.push({ ...first, status: statusOf(m, first) });
  while (out.length < m.reservadas) { const i = m.seed + out.length * 5 + 60; out.push({ conta: `p${i}`, nome: personName(i, many), status: m.state === "proxima" && i % 3 === 0 ? "reservada" : STATUS[m.state], ...(["acontecendo", "encerrada"].includes(m.state) && { posicoes: [spotOf(m, i)] }) }); }
  return out;
}

const find = (area, id) => casosNow()[area].find((x) => x.id === id) || fail("nao-existe", "Este caso não está mais aqui.", 404);
const waiting = (area, id) => { const x = find(area, id); if (x.feito) fail("ja-decidido", "Outra pessoa da equipe já decidiu este caso."); return x; };
const why = (text) => { const t = String(text || "").trim(); if (t.length < 10) fail("dado-invalido", "Explique em pelo menos 10 letras. Os dois lados vão ler.", 400); return t; };
const now = () => new Date().toISOString();
const line = (x, patch, detalhe) => [{ id: x.id, nome: x.nome, alvo: x.participacao || x.id, patch: { ...patch, decididoEm: now() }, detalhe }];

/** O horário que passa a valer. way: "pessoa", "loja" ou "outro", com from e to. Vai até o combinado da missão. */
export function hoursOf(x, way, from, to) {
  if (way !== "outro") { const side = way === "loja" ? x.caso.offer : x.caso; return { from: side.from, to: side.to, hours: Math.min(side.hours, x.mission.hours) }; }
  return { from, to, hours: (toHours(to) - toHours(from) + 24) % 24 };
}
export const hoursError = (x, h) => (!h.hours || h.hours > x.mission.hours ? `A saída vem depois da entrada, e o total vai até ${count(x.mission.hours, "hora", "horas")}.` : "");
function decideHoursDemo(id, way, motivo, from, to) {
  const x = waiting("horas", id), h = hoursOf(x, way, from, to), text = why(motivo);
  if (hoursError(x, h)) fail("horario", hoursError(x, h));
  record("horas", `horas.${way}`, line(x, { feito: way, motivo: text, horas: h }, { decisao: way, motivo: text }));
}
/** certa: não conta como falta. falta: vira falta registrada agora, com a suspensão da regra. Dá para desfazer em Faltas. */
function decideDeniedDemo(id, way, motivo) {
  const x = waiting("negadas", id), text = why(motivo), at = Date.now(), { id: _, caso, feito, desde, responderAte, atrasado, tipo, ...rest } = x, m = missoesNow().find((y) => y.id === x.mission.id);
  const value = x.mission.rate * x.mission.hours;
  record("negadas", `negada.${way}`, line(x, { feito: way, motivo: text }, { decisao: way, motivo: text }), way === "falta" ? { faltas: { [`f-${id}`]: { ...rest, tipo: "falta", novo: true, marcadaEm: now(), valor: value, cobra: Math.round(value * (100 + (m?.taxa ?? 0))) / 100, saldo: 60 + (((m?.seed ?? 1) * 37) % 1900), suspensao: { ate: new Date(at + inDays(pauseDays(x.vez))).toISOString() }, outraSuspensao: null } } } : {});
}
/** aceitar: a falta e a suspensão somem. negar: tudo continua, e a pessoa pode explicar de novo. */
function decideExcuseDemo(id, way, motivo) {
  const x = waiting("suspensoes", id), text = why(motivo);
  record("suspensoes", `suspensao.${way}`, line(x, { feito: way, motivo: text }, { decisao: way, motivo: text }), { faltas: { [x.participacao]: way === "aceitar" ? { feito: "justificada" } : { justificativa: null } } });
}
/** Sem prazo para a equipe. A justificativa que esperava resposta não faz mais sentido e sai da fila junto. */
function undoAbsenceDemo(id, motivo) {
  const f = faltasNow().find((x) => x.id === id) || fail("situacao", "Esta falta já foi desfeita."), text = why(motivo);
  record("faltas", "falta.desfazer.equipe", line(f, { feito: "desfeita", motivo: text }, { motivo: text }), f.justificativa ? { suspensoes: { [f.justificativa]: { feito: "desfeita", motivo: text, decididoEm: now() } } } : {});
}
/** O que já aconteceu na missão, do mais novo ao mais antigo. */
function historyOfDemo(m, team) {
  const made = startOf(m) - inDays(3), out = [{ id: "pub", title: "A loja publicou", at: made }], at = Date.now();
  if (m.reservadas) out.push({ id: "res", title: m.reservadas === m.seats ? "Todos os lugares reservados" : `${count(m.reservadas, "lugar reservado", "lugares reservados")} de ${m.seats}`, at: made + 5 * 36e5 });
  if (m.state === "cancelada") out.push({ id: "off", title: "Missão cancelada", text: `Por ${m.cancelamento.por}`, at: Date.parse(m.cancelamento.em) });
  else {
    if (startOf(m) <= at) out.push({ id: "on", title: "Começou", text: m.chegaram ? `${count(m.chegaram, "pessoa fez", "pessoas fizeram")} check-in` : "Ninguém fez check-in", at: startOf(m) });
    if (endAt(m) <= at) out.push({ id: "end", title: "Terminou", text: m.feitas ? `${count(m.feitas, "pessoa trabalhou", "pessoas trabalharam")}` : "Ninguém trabalhou", at: endAt(m) });
    for (const p of team) if (p.status === "falta") out.push({ id: `f${p.conta}`, title: "Falta registrada", text: p.nome, at: endAt(m) + 6e4 });
  }
  return out.sort((a, b) => b.at - a.at);
}

const NONE = [], NO_CASES = { horas: [], negadas: [], suspensoes: [] };
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const casosNow = linkRead("casosNow", casosNowDemo, () => NO_CASES);
export const faltasNow = linkRead("faltasNow", faltasNowDemo, () => NONE);
export const missoesNow = linkRead("missoesNow", missoesNowDemo, () => NONE);
/** Só com a API: as passadas, página por página. Na demonstração, estão em missoesNow. */
export const pastNow = linkRead("pastNow", () => null, () => null);
export const peopleOf = linkRead("peopleOf", peopleOfDemo, () => NONE);
export const historyOf = linkRead("historyOf", historyOfDemo, () => NONE);
export const decideHours = link("decideHours", decideHoursDemo);
export const decideDenied = link("decideDenied", decideDeniedDemo);
export const decideExcuse = link("decideExcuse", decideExcuseDemo);
export const undoAbsence = link("undoAbsence", undoAbsenceDemo);
