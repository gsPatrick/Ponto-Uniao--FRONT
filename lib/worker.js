/** O que a área do autônomo calcula a partir das missões. */
import { ME } from "@/services/missions";
import { brl } from "@/lib/themes";
import { CONFIRM_FROM, addDays, agreed, bySoonest, dayShort, hoursUntil, km, overlaps, parse, pay, role, shortDate, time, workedHours } from "@/lib/missions";
import { FIRST_SCORE, NEAR_KM, SEALS } from "@/lib/rules";

export const mineOf = (missions) => missions
  .map((m) => ({ m, me: m.people.find((p) => p.id === ME) }))
  .filter((x) => x.me)
  .sort((a, b) => bySoonest(a.m, b.m));

const GRACE = 0.5; // horas depois do fim para ainda fazer o check-out
/** Problema da missão, se houver: sem stage, falta a pessoa informar os horários. */
export function issueOf(m, me) {
  if (!me || m.canceled) return null;
  if (me.status === "analise") return me.issue;
  if (hoursUntil(m) + agreed(m, me) > -GRACE) return null;
  if (me.status === "presente") return { kind: me.manual ? "entrada" : "saida" };
  return ["reservada", "confirmada"].includes(me.status) ? { kind: "entrada" } : null;
}
/** A pessoa precisa agir: informar horários ou responder à loja. */
export const needsMe = (issue) => !!issue && (!issue.stage || issue.stage === "outro");
/** Valor de uma missão já feita: o combinado, ou o que ficou acertado depois da análise. */
export const earned = (m, me) => (me.status === "analise" ? me.issue.hours * m.rate : me.value ?? Math.round(workedHours(m, me) * m.rate * 100) / 100);

export const available = (missions) => missions
  .filter((m) => !m.canceled && m.people.length < m.seats && hoursUntil(m) > 0 && !m.barred?.includes(ME) && !m.people.some((p) => p.id === ME));
/** Lotadas, mas ainda por começar: a pessoa pode pedir para ser avisada. */
export const fullOnes = (missions) => missions.filter((m) => !m.canceled && m.people.length >= m.seats && hoursUntil(m) > 0 && !m.barred?.includes(ME) && !m.people.some((p) => p.id === ME));

/** Loja que a pessoa escolheu não ver. Vale a identidade da loja; sem ela, o nome. */
export const isHidden = (m, s) => (m.companyId && s.lojasEscondidas?.length ? s.lojasEscondidas.some((l) => l.id === m.companyId) : s.lojasBloqueadas.includes(m.place));
/** Dá para dizer a distância? Falta o CEP da pessoa, ou ele ainda não foi localizado. */
export const located = (missions, s) => s.cepLocalizado ?? (!missions.length || missions.some((m) => m.km != null));

const period = (m) => (m.start < 12 ? "manha" : m.start < 18 ? "tarde" : "noite");
/** A missão combina com as preferências? Lista vazia vale como "todas". */
export const matches = (m, s, trainings) => (s.distancia === "todas" || m.km <= Number(s.distancia))
  && !s.bloqueados.includes(m.date)
  && !isHidden(m, s)
  && pay(m) >= Number(s.minimo)
  && (!s.funcoes.length || s.funcoes.includes(m.role))
  && (!s.dias.length || s.dias.includes(String(parse(m.date).getDay())))
  && (!s.periodos.length || s.periodos.includes(period(m)))
  && !(s.liberadas && needsTraining(m, trainings));

/** Cursos que faltam: o da função e os que a empresa exigiu nesta missão. */
export const missingCourses = (m, trainings) => [...new Set([...(role(m.role).training ? [m.role] : []), ...(m.needs?.trainings || [])])].filter((id) => !trainings.includes(id));
export const needsTraining = (m, trainings) => missingCourses(m, trainings).length > 0;

const SEAL = {
  confianca: (d) => d.worker.rating >= 4.5 && d.worker.done >= 10,
  pontual: (d) => presence(d).rate >= 0.95 && d.worker.done >= 5,
};
export const hasSeal = (data, id) => !!SEAL[id]?.(data);
export const seals = (data) => SEALS.map((s) => ({ ...s, ok: hasSeal(data, s.id) }));
/** Conquista exigida pela função ou pela empresa, se a pessoa ainda não tem. */
export const missingSeal = (m, data) => [role(m.role).seal, m.needs?.seal].find((id) => id && !hasSeal(data, id)) || "";
/** A empresa pediu nota mínima e a pessoa ainda não chega lá. */
export const lowRating = (m, data) => !!m.needs?.rating && data.worker.rating < m.needs.rating;
/** Pode reservar? Só os requisitos; horário, suspensão e lotação são outra conversa. */
export const qualifies = (m, data) => !needsTraining(m, data.worker.trainings) && !missingSeal(m, data) && !lowRating(m, data);

/** Formato do MissionCard. */
export const asCard = (m, trainings, withDay) => ({
  role: role(m.role).name, pay: pay(m), place: m.unit ? `${m.place}, ${m.unit}` : m.place,
  when: withDay ? `${dayShort(m.date)}, ${time(m)}` : time(m), distance: km(m.km),
  note: needsTraining(m, trainings) ? "Pede treinamento" : "",
});

export const total = (items) => items.reduce((t, i) => t + i.pay, 0);
const keyOf = (i) => i.id || `${i.date}-${i.role}-${i.place}`;
/** Próximo repasse: horas já confirmadas (ready), as que a loja vai confirmar (waiting) e o que já foi antecipado. */
export function earnings({ missions, next, paid = [], advances = [], holds = [] }) {
  // A missão que já virou ganho ou já foi paga vem por lá: contar pelas duas listas dobraria o valor.
  const settled = new Set([...next.items, ...[...paid, ...advances].flatMap((p) => p.items)].map((i) => i.mission).filter(Boolean));
  const done = mineOf(missions).filter(({ m, me }) => ["finalizada", "analise"].includes(me.status) && !settled.has(m.id)).map(({ m, me }) => ({ id: m.id, role: m.role, place: m.place, date: m.date, pay: earned(m, me), waiting: !me.hoursOk, analysis: me.status === "analise" }));
  const early = advances.filter((a) => a.week === next.date && !a.credito).flatMap((a) => a.items);
  const taken = new Set(early.map((i) => i.key));
  const items = [...done, ...next.items].map((i) => ({ ...i, key: keyOf(i) })).filter((i) => !taken.has(i.key))
    // Valor retido por análise: aparece na lista, mas não entra no Pix até ser liberado.
    .map((i) => ({ ...i, held: holds.some((h) => h.key === i.key && h.stage !== "liberado") }));
  return { items, ready: total(items.filter((i) => !i.waiting && !i.held)), waiting: total(items.filter((i) => i.waiting && !i.held)), held: total(items.filter((i) => i.held)), advanced: total(early) };
}
/** Todo Pix, do mais novo ao mais antigo. early marca os antecipados; situacao diz se o banco já confirmou. */
export const received = ({ paid, advances = [] }) => [
  ...advances.map((a) => ({ ...a, early: true, total: total(a.items) - a.fee })).reverse(),
  ...paid.map((w) => ({ ...w, id: w.id || w.date, total: total(w.items) - (w.fee || 0), fee: w.fee || 0 })).reverse(),
].sort((a, b) => b.date.localeCompare(a.date));

/** O banco ainda não confirmou: conta no extrato, mas não vale como comprovante nem no informe. */
export const isSending = (pix) => pix.situacao === "enviando";
export const settledOnly = (pixes) => pixes.filter((p) => !isSending(p));

/** Onde está o dinheiro de uma missão: já saiu em um Pix, ou ficou retido para análise. */
export function pixOf(data, id) {
  const same = (i) => i.id === id || i.key === id || i.mission === id;
  const pix = received(data).find((p) => p.items.some(same));
  const hold = (data.holds || []).find((h) => same(h) && h.stage !== "liberado");
  return { paidOn: pix?.date, early: !!pix?.early, held: !!hold };
}

const WEEKS = 6;
/** Repasses e o próximo, do mais antigo ao mais novo. Semana sem Pix entra vazia, para o gráfico nunca ficar pela metade. */
export function payWeeks(data) {
  const { items, ready } = earnings(data);
  const paid = received({ paid: data.paid });
  const back = paid.length ? Math.round((parse(data.next.date) - parse(paid.at(-1).date)) / (7 * 864e5)) : 0;
  const all = Array.from({ length: Math.max(WEEKS - 1, back) }, (_, i) => addDays(data.next.date, -7 * (i + 1))).reverse();
  return [...all.map((date) => paid.find((w) => w.date === date) || { date, items: [], total: 0, empty: true }), { date: data.next.date, items, total: ready, next: true }];
}

/** Semana do próximo Pix: o que já foi feito e o que está reservado até lá. */
export function weekPlan(data) {
  const { ready, waiting, advanced } = earnings(data);
  const planned = mineOf(data.missions).filter(({ m, me }) => !m.canceled && !issueOf(m, me) && ["reservada", "confirmada", "presente"].includes(me.status) && m.date < data.next.date);
  return { done: ready + waiting + advanced, planned: planned.reduce((t, { m, me }) => t + agreed(m, me) * m.rate, 0) };
}

/** Central de avisos, respeitando o que a pessoa ligou em Configurações. */
export function notices(data, s, near) {
  if (!s.canalApp) return [];
  const list = [];
  const { ready } = earnings(data);
  for (const { m, me } of mineOf(data.missions)) {
    const where = `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}`;
    const issue = issueOf(m, me);
    if (needsMe(issue)) { list.push({ id: `problema-${m.id}-${issue.stage || "novo"}`, title: issue.stage ? "A loja informou outro horário" : issue.kind === "saida" ? "Faltou o check-out" : "Faltou o check-in", text: where, mission: m.id }); continue; }
    if (issue) { list.push({ id: `analise-${m.id}-${issue.stage}`, title: "Horários em análise", text: where, mission: m.id }); continue; }
    if (m.canceled) list.push({ id: `cancelada-${m.id}`, title: "A loja cancelou a missão", text: where, mission: m.id });
    else if (s.lembrete && me.status === "reservada" && hoursUntil(m) <= CONFIRM_FROM) list.push({ id: `presenca-${m.id}`, title: "Confirme sua presença", text: where, mission: m.id });
    else if (s.pagamentos && me.status === "finalizada") list.push({ id: `horas-${m.id}-${me.hoursOk}`, title: me.hoursOk ? "A loja confirmou suas horas" : "A loja está conferindo suas horas", text: `${where}. ${brl(earned(m, me))}` });
  }
  for (const e of data.events || []) if (e.to === "voce") list.unshift({ id: e.id, title: e.title, text: e.text, ...(e.mission && { mission: e.mission }) });
  for (const m of available(data.missions)) if (s.aviseMe.includes(m.id) && !isHidden(m, s)) list.unshift({ id: `abriu-${m.id}-${m.people.length}`, title: "Abriu um lugar", text: `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}`, mission: m.id });
  const close = near.find((m) => m.km != null && m.km <= NEAR_KM);
  if (s.perto && close) list.push({ id: `vaga-${close.id}`, title: "Vaga perto de você", text: `${role(close.role).name}, ${dayShort(close.date)}. ${brl(pay(close))}`, mission: close.id });
  if (s.pagamentos) {
    const last = settledOnly(data.paid).at(-1);
    if (ready || last) list.push({ id: `proximo-${data.next.date}`, title: `Próximo Pix em ${shortDate(data.next.date)}`, text: `${brl(ready)} com as horas já confirmadas.` });
    if (last) list.push({ id: `pago-${last.date}`, title: "Pix enviado", text: `${brl(total(last.items))} em ${shortDate(last.date)}.` });
  }
  return list;
}

/** Missão da pessoa que bate com o horário desta, se houver. */
export const clashOf = (mission, missions) => missions.find((m) => m.id !== mission.id && !m.canceled && overlaps(m, mission) && m.people.some((p) => p.id === ME && !["finalizada", "falta", "analise", "barrada"].includes(p.status)));

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Busca por função, loja ou bairro. Todas as palavras precisam aparecer. */
export const finds = (m, query) => { const text = plain(`${role(m.role).name} ${m.place} ${m.unit}`); return plain(query).split(/\s+/).every((w) => text.includes(w)); };

/** O aviso mais importante de uma vaga, em poucas palavras. */
export function tileNote(m, missions, trainings) {
  if (needsTraining(m, trainings)) return "Pede treinamento";
  if (role(m.role).seal || m.needs?.seal) return "Missão especial";
  if (clashOf(m, missions)) return "Horário ocupado";
  return m.seats - m.people.length === 1 ? "Último lugar" : "";
}

/** Horas de um ganho já pago, pelo valor por hora da função. */
export const hoursOf = (i) => (i.credito ? 0 : i.hours ?? i.pay / role(i.role).rate);

/** Presença: missões feitas, faltas e cancelamentos com antecedência. As listas trazem só as mais novas; `numeros`, da API, conta todas. */
export function presence(data) {
  const absences = mineOf(data.missions).filter(({ me }) => me.status === "falta").map(({ m }) => m);
  const cancels = data.cancels || [];
  const missed = data.numeros?.faltas ?? absences.length;
  return { done: data.worker.done, absences, cancels, missed, dropped: data.numeros?.cancelamentos ?? cancels.length, isNew: !data.worker.done && !missed, rate: data.worker.done / Math.max(1, data.worker.done + missed) };
}
/** Nota para mostrar; traço enquanto ninguém avaliou. */
export const grade = (worker) => (worker.rating ? worker.rating.toLocaleString("pt-BR") : "–");
const VETERAN = 25;
/** Pontuação de exemplo, de 0 a 100. A conta oficial ainda será definida pelo cliente. */
export function score(data) {
  const { done, rate, isNew, missed } = presence(data);
  // Sem avaliação e sem falta, vale a pontuação inicial: a primeira missão não pode derrubar ninguém.
  const fresh = !data.worker.rating && !missed;
  const parts = [
    { id: "nota", name: "Nota das lojas", text: data.worker.rating ? `${grade(data.worker)} de 5` : "Sem avaliação ainda", got: Math.round((data.worker.rating / 5) * 40), max: 40 },
    { id: "presenca", name: "Presença", text: isNew ? "Sem missões ainda" : `${Math.round(rate * 100)}% das missões`, got: Math.round(rate * 40), max: 40 },
    { id: "feitas", name: "Experiência", text: `${done} de ${VETERAN} missões`, got: Math.round(Math.min(1, done / VETERAN) * 20), max: 20 },
  ];
  return { parts, isNew: fresh, value: fresh ? FIRST_SCORE : parts.reduce((t, p) => t + p.got, 0) };
}

/** Cópia dos dados da pessoa: nada da empresa, de outras pessoas, nem o código da loja. */
export const ownCopy = ({ worker, missions, next, paid, advances = [], cancels = [], pause = null, holds = [] }) => ({
  perfil: worker,
  missoes: mineOf(missions).map(({ m, me }) => { const { people, code, company, by, at, batch, barred, lost, prepaid, settled, ...rest } = m; return { ...rest, minhaParte: me }; }),
  proximoRepasse: next, repasses: paid, antecipacoes: advances, cancelamentos: cancels, suspensao: pause, valoresRetidos: holds,
});
