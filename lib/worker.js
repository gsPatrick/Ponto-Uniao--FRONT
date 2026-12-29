/** O que a área do autônomo calcula a partir das missões. */
import { ME } from "@/services/missions";
import { fillWeeks, payoutOf } from "@/lib/advance";
import { brl } from "@/lib/themes";
import { addDays, agreed, bySoonest, count, dayShort, hoursUntil, km, overlaps, parse, pay, role, ruleOf, shortDate, time, today, workedHours } from "@/lib/missions";
import { jobOf, notOpenYet, termOf } from "@/lib/booking";
import { COMMUNITY, FIRST_SCORE, NEAR_KM, PAYOUT_DAY, PUNCTUAL_DONE, PUNCTUAL_RATE, RATE_ASK_DAYS, SEALS, TRUST_DONE, TRUST_RATING } from "@/lib/rules";
import { rulesNow, rulesOf } from "@/services/rules";
import { pointsNotice } from "@/lib/communityPoints";
import { noSino } from "@/lib/config/avisos";
import { configNow } from "@/services/config";

export const mineOf = (missions) => missions
  .map((m) => ({ m, me: m.people.find((p) => p.id === ME) }))
  .filter((x) => x.me)
  .sort((a, b) => bySoonest(a.m, b.m));

/** O dia que já vem escrito: o da missão escolhida, sem passar de hoje. Sem missão, hoje. */
export const accidentDay = (list, id, now = today()) => { const date = list.find((m) => m.id === id)?.date; return date && date < now ? date : now; };

/** Do item mais novo para o mais antigo, pelo dia. */
export const byNewest = (a, b) => b.date.localeCompare(a.date);
/** O código do Pix, com o nome certo: o do banco (fimAFim), quando ele já existe; antes disso, o número do pedido aqui dentro. Sem nenhum, null. */
export const pixCode = ({ fimAFim, idBanco }) => (fimAFim ? ["Código no banco", fimAFim] : idBanco ? ["Código do pedido", idBanco] : null);

/** O que já passou, da missão mais nova para a mais antiga. */
export const newestFirst = (list) => [...list].sort((a, b) => bySoonest(b.m, a.m));

/** Problema da missão, se houver: sem stage, falta a pessoa informar os horários. */
export function issueOf(m, me) {
  if (!me || m.canceled) return null;
  if (me.status === "analise") return me.issue;
  if (hoursUntil(m) + agreed(m, me) > -ruleOf(m, "CHECKOUT_UNTIL")) return null;
  if (me.status === "presente") return { kind: me.manual ? "entrada" : "saida" };
  return ["reservada", "confirmada"].includes(me.status) ? { kind: "entrada" } : null;
}
/** A pessoa precisa agir: informar horários ou responder à loja. */
/** O Início pede a nota da loja só por alguns dias depois da missão: a antiga não pode esconder a próxima reserva. Em Missões, dá para avaliar sempre. */
export const asksRating = (m, me, today) => me.status === "finalizada" && me.storeRating === undefined && RATE_ASK_DAYS > 0 && addDays(m.date, RATE_ASK_DAYS) >= today;
export const needsMe = (issue) => !!issue && (!issue.stage || issue.stage === "outro");
/** Valor de uma missão já feita: o combinado, ou o que ficou acertado depois da análise. */
export const earned = (m, me) => (me.status === "analise" ? me.issue.hours * m.rate : me.value ?? Math.round(workedHours(m, me) * m.rate * 100) / 100);

/** Por começar e sem a pessoa nela, mesmo que ainda não dê para reservar. É o que uma missão salva ou um link pode mostrar. */
export const upcoming = (missions) => missions.filter((m) => !m.canceled && hoursUntil(m) > 0 && !m.barred?.includes(ME) && !m.people.some((p) => p.id === ME));
/** Fora dos dias que já abriram, ou no horário de outra reserva, a missão não aparece como disponível. */
const reachableNow = (missions) => upcoming(missions).filter((m) => !notOpenYet(m) && !clashOf(m, missions));
export const available = (missions) => reachableNow(missions).filter((m) => m.people.length < m.seats);
/** Lotadas, mas ainda por começar: a pessoa pode pedir para ser avisada. */
export const fullOnes = (missions) => reachableNow(missions).filter((m) => m.people.length >= m.seats);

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
export const missingCourses = (m, trainings) => [...new Set([...(jobOf(m).training ? [m.role] : []), ...(m.needs?.trainings || [])])].filter((id) => !trainings.includes(id));
export const needsTraining = (m, trainings) => missingCourses(m, trainings).length > 0;

const SEAL = {
  confianca: (d) => d.worker.rating >= TRUST_RATING && d.worker.done >= TRUST_DONE,
  pontual: (d) => presence(d).rate >= PUNCTUAL_RATE / 100 && d.worker.done >= PUNCTUAL_DONE,
};
export const hasSeal = (data, id) => !!SEAL[id]?.(data);
export const seals = (data) => SEALS.map((s) => ({ ...s, ok: hasSeal(data, s.id) }));
/** Conquista exigida pela função ou pela empresa, se a pessoa ainda não tem. */
export const missingSeal = (m, data) => [jobOf(m).seal, m.needs?.seal].find((id) => id && !hasSeal(data, id)) || "";
/** A empresa pediu nota mínima e a pessoa ainda não chega lá. */
export const lowRating = (m, data) => !!m.needs?.rating && data.worker.rating < m.needs.rating;
/** Pode reservar? Só os requisitos; horário, suspensão e lotação são outra conversa. */
export const qualifies = (m, data) => !needsTraining(m, data.worker.trainings) && !missingSeal(m, data) && !lowRating(m, data);

/** [EX] Toda missão depende destes documentos; os outros são opcionais. */
const EVERY = ["identidade", "selfie"];
/**
 * O que está com a equipe e impede uma reserva nova; a já feita não cai. s: as configurações da pessoa.
 * null, { kind: "conta" } (em verificação), { kind: "documento", id, refused } ou { kind: "carteira", ate }. A carteira só entra quando é só ela que falta.
 */
export function reviewOf(m, data, s) {
  if (s.verificacao) return { kind: "conta" };
  const ask = s.docPedido;
  const id = EVERY.find((d) => s.documentos?.[d] === "analise" || (ask?.doc === d && (ask.situacao === "analise" || ask.recusado)));
  if (id) return { kind: "documento", id, refused: !!(ask?.doc === id && ask.recusado) };
  const left = missingCourses(m, data.worker.trainings), card = s.carteira;
  return card?.situacao === "analise" && left.length && left.every((c) => card.funcoes.includes(c)) ? { kind: "carteira", ate: card.ate } : null;
}

/** Formato do MissionCard. */
export const asCard = (m, trainings, withDay) => ({
  role: role(m.role).name, pay: pay(m), place: m.unit ? `${m.place}, ${m.unit}` : m.place,
  when: withDay ? `${dayShort(m.date)}, ${time(m)}` : time(m), distance: m.km == null ? "" : km(m.km), // sem distância, a linha some; o detalhe da missão explica
  note: needsTraining(m, trainings) ? "Pede treinamento" : "",
});

export const total = (items) => items.reduce((t, i) => t + i.pay, 0);
const keyOf = (i) => i.id || `${i.date}-${i.role}-${i.place}`;
/** O próximo Pix: { date, total, later }. Cada valor guarda o dia dele (due), marcado quando a loja confirma; later é o que sai em outro dia. */
function nextPix(items) {
  const days = [...new Set(items.map((i) => i.due))].sort();
  const on = (date) => ({ date, total: total(items.filter((i) => i.due === date)) });
  return days.length ? { ...on(days[0]), later: days.slice(1).map(on) } : { date: payoutOf(today(), PAYOUT_DAY), total: 0, later: [] };
}
/** O dinheiro que ainda não saiu: disponível (ready), a confirmar pela loja (waiting), retido (held), o próximo Pix (next) e o que já foi antecipado dele. */
export function earnings({ missions, next, paid = [], advances = [], holds = [] }) {
  // A missão que já virou ganho ou já foi paga vem por lá: contar pelas duas listas dobraria o valor.
  const settled = new Set([...next.items, ...[...paid, ...advances].flatMap((p) => p.items)].map((i) => i.mission).filter(Boolean));
  const done = mineOf(missions).filter(({ m, me }) => ["finalizada", "analise"].includes(me.status) && !settled.has(m.id)).map(({ m, me }) => ({ id: m.id, mission: m.id, role: m.role, place: m.place, date: m.date, pay: earned(m, me), waiting: !me.hoursOk, due: me.payOn || next.date, analysis: me.status === "analise" }));
  const taken = new Set(advances.filter((a) => !a.credito).flatMap((a) => a.items).map((i) => i.key));
  const items = [...done, ...next.items].map((i) => ({ due: next.date, ...i, key: keyOf(i) })).filter((i) => !taken.has(i.key))
    // Valor retido por análise: aparece na lista, mas não entra no Pix até ser liberado.
    .map((i) => ({ ...i, held: holds.some((h) => h.key === i.key && h.stage !== "liberado") }));
  const free = items.filter((i) => !i.waiting && !i.held);
  const pix = nextPix(free);
  const early = advances.filter((a) => a.week === pix.date && !a.credito).flatMap((a) => a.items);
  return { items, next: pix, ready: total(free), waiting: total(items.filter((i) => i.waiting && !i.held)), held: total(items.filter((i) => i.held)), advanced: total(early) };
}
/** Todo Pix, do mais novo ao mais antigo. early marca os antecipados; situacao diz se já foi enviado. */
export const received = ({ paid, advances = [] }) => [
  ...advances.map((a) => ({ ...a, early: true, total: total(a.items) - a.fee })).reverse(),
  ...paid.map((w) => ({ ...w, id: w.id || w.date, total: total(w.items) - (w.fee || 0), fee: w.fee || 0 })).reverse(),
].sort(byNewest);

/** O dia em que o Pix caiu. É ele que diz o mês e o ano; `date` é o dia do repasse. */
export const payDay = (pix) => pix.paidOn || pix.date;
/** A equipe ainda não enviou: conta no extrato, mas não vale como comprovante nem no informe. */
export const isSending = (pix) => pix.situacao === "enviando";
export const settledOnly = (pixes) => pixes.filter((p) => !isSending(p));

/** Quantas missões há nestes ganhos. O valor que voltou de um Pix é outro ganho da mesma missão: conta uma vez só. */
export const jobsIn = (items) => new Set(items.map((i) => i.mission || i)).size;
/** O que voltou de um Pix desta missão e espera o próximo. */
export const backOf = (data, id) => earnings(data).items.filter((i) => i.mission === id && i.id !== id && !i.waiting).reduce((t, i) => t + i.pay, 0);
/** Onde está o dinheiro de uma missão: já saiu em um Pix, ou ficou retido para análise. */
export function pixOf(data, id) {
  const same = (i) => i.id === id || i.key === id || i.mission === id;
  const pix = received(data).find((p) => p.items.some(same));
  const hold = (data.holds || []).find((h) => same(h) && h.stage !== "liberado");
  return { paidOn: pix && payDay(pix), sending: !!pix && isSending(pix), early: !!pix?.early, held: !!hold, back: pix ? backOf(data, id) : 0 };
}

const WEEKS = 6;
/** Repasses e o próximo, do mais antigo ao mais novo. Semana sem Pix entra vazia, para o gráfico nunca ficar pela metade. */
export function payWeeks(data) {
  const { items, next } = earnings(data);
  return fillWeeks(received({ paid: data.paid }), { date: next.date, items, total: next.total, next: true }, WEEKS);
}

/** Semana do próximo Pix: o que já foi feito e o que está reservado até lá. */
export function weekPlan(data) {
  const { ready, waiting, advanced, next } = earnings(data);
  const planned = mineOf(data.missions).filter(({ m, me }) => !m.canceled && !issueOf(m, me) && ["reservada", "confirmada", "presente"].includes(me.status) && m.date < next.date);
  return { done: ready + waiting + advanced, planned: planned.reduce((t, { m, me }) => t + agreed(m, me) * m.rate, 0) };
}

/** Central de avisos, respeitando o que a pessoa ligou em Configurações. */
export function notices(data, s, near) {
  const { avisos } = configNow(), bell = (id, must) => noSino(avisos, "autonomo", s, id, must), money = bell("pagamentos", true);
  const list = [], hours = []; // as horas já passadas vão para o fim, da mais nova para a mais antiga
  const { ready, next } = earnings(data);
  for (const { m, me } of mineOf(data.missions)) {
    const where = `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}`;
    const issue = issueOf(m, me);
    if (needsMe(issue)) { list.push({ id: `problema-${m.id}-${issue.stage || "novo"}`, title: issue.stage ? "A loja informou outro horário" : issue.kind === "saida" ? "Faltou o check-out" : "Faltou o check-in", text: where, mission: m.id }); continue; }
    if (issue) { list.push({ id: `analise-${m.id}-${issue.stage}`, title: "Horários em análise", text: where, mission: m.id }); continue; }
    if (m.canceled) { if (bell()) list.push({ id: `cancelada-${m.id}`, title: "A loja cancelou a missão", text: where, mission: m.id }); } else if (bell("lembrete") && me.status === "reservada" && hoursUntil(m) <= termOf(me, "CONFIRM_FROM", m.role)) list.push({ id: `presenca-${m.id}`, title: "Confirme sua presença", text: where, mission: m.id });
    else if (money && me.status === "finalizada") hours.unshift({ id: `horas-${m.id}-${me.hoursOk}`, title: me.hoursOk ? "A loja confirmou suas horas" : "A loja está conferindo suas horas", text: `${where}. ${brl(earned(m, me))}` });
  }
  for (const e of data.events || []) if (e.to === "voce" && bell("", e.must)) list.unshift({ id: e.id, title: e.title, text: e.text, ...(e.mission && { mission: e.mission }), ...(e.href && { href: e.href }) });
  if (bell()) for (const m of available(data.missions)) if (s.aviseMe.includes(m.id) && !isHidden(m, s)) list.unshift({ id: `abriu-${m.id}-${m.people.length}`, title: "Abriu um lugar", text: `${role(m.role).name}, ${dayShort(m.date)}, ${time(m)}`, mission: m.id });
  if (COMMUNITY && bell("comunidade")) list.push(...pointsNotice(s, configNow().comunidade.limites));
  const close = near.find((m) => m.km != null && m.km <= NEAR_KM);
  if (bell("perto") && close) list.push({ id: `vaga-${close.id}`, title: "Missão perto de você", text: `${role(close.role).name}, ${dayShort(close.date)}. ${brl(pay(close))}`, mission: close.id });
  if (money) {
    const last = settledOnly(data.paid).at(-1);
    if (ready || last) list.push({ id: `proximo-${next.date}`, title: `Próximo Pix em ${shortDate(next.date)}`, text: `${brl(next.total)} com as horas já confirmadas.`, href: "/autonomo/ganhos" });
    if (last) list.push({ id: `pago-${last.date}`, title: "Pix enviado", text: `${brl(total(last.items))} em ${shortDate(last.date)}.`, href: "/autonomo/ganhos?aba=extrato" });
  }
  return [...list, ...hours];
}

/** Missão da pessoa que bate com o horário desta, se houver. */
export const clashOf = (mission, missions) => missions.find((m) => m.id !== mission.id && !m.canceled && overlaps(m, mission) && m.people.some((p) => p.id === ME && !["finalizada", "falta", "analise", "barrada"].includes(p.status)));

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Busca por função, loja ou bairro. Todas as palavras precisam aparecer. */
export const finds = (m, query) => { const text = plain(`${role(m.role).name} ${m.place} ${m.unit}`); return plain(query).split(/\s+/).every((w) => text.includes(w)); };

/** O aviso mais importante de uma missão, em poucas palavras. */
export function tileNote(m, missions, trainings) {
  if (needsTraining(m, trainings)) return "Pede treinamento";
  if (jobOf(m).seal || m.needs?.seal) return "Missão especial";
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
/** A média dos pesos de cada missão, na regra do dia em que ela foi publicada. As três partes somam 100. Mesma conta de pesosJuntos, na API. groups: [{ version, n }] */
export function joinWeights(groups, valuesOf) {
  const all = groups.reduce((t, g) => t + g.n, 0), mean = (id) => Math.round(groups.reduce((t, g) => t + valuesOf(g.version)[id] * g.n, 0) / all);
  const rating = mean("WEIGHT_RATING"), there = Math.min(100 - rating, mean("WEIGHT_PRESENCE"));
  return { rating, there, done: 100 - rating - there, full: Math.max(1, mean("VETERAN")) };
}
/** Em "todos", valem os pesos de agora. Em "novas", os de cada missão feita ou com falta; quem ainda não tem nenhuma segue os de agora. */
function weightsOf(data) {
  const { version, values } = rulesNow(), plain = [{ version, n: 1 }];
  if (values.SCORE_FOR !== "novas") return joinWeights(plain, () => values);
  const mine = mineOf(data.missions).filter(({ me }) => ["finalizada", "falta"].includes(me.status));
  // As feitas que já saíram da lista são as mais antigas: contam na primeira versão.
  const old = data.worker.done - mine.filter(({ me }) => me.status === "finalizada").length;
  const groups = [...mine.map(({ m }) => ({ version: m.ruleVersion, n: 1 })), ...(old > 0 ? [{ n: old }] : [])];
  return joinWeights(groups.length ? groups : plain, rulesOf);
}
/** Pontuação de 0 a 100. Com a API, vem pronta em numeros.pontuacao. */
export function score(data) {
  if (data.numeros?.pontuacao) return data.numeros.pontuacao;
  const { rating: WEIGHT_RATING, there: WEIGHT_PRESENCE, done: WEIGHT_DONE, full: VETERAN } = weightsOf(data);
  const { done, rate, isNew, missed } = presence(data);
  // Sem avaliação e sem falta, vale a pontuação inicial: a primeira missão não pode derrubar ninguém.
  const fresh = !data.worker.rating && !missed;
  const parts = [
    { id: "nota", name: "Nota das lojas", text: data.worker.rating ? `${grade(data.worker)} de 5` : "Sem avaliação ainda", got: Math.round((data.worker.rating / 5) * WEIGHT_RATING), max: WEIGHT_RATING },
    { id: "presenca", name: "Presença", text: isNew ? "Sem missões ainda" : `${Math.round(rate * 100)}% das missões`, got: Math.round(rate * WEIGHT_PRESENCE), max: WEIGHT_PRESENCE },
    { id: "feitas", name: "Experiência", text: done >= VETERAN ? count(done) : `${done} de ${count(VETERAN)}`, got: Math.round(Math.min(1, done / VETERAN) * WEIGHT_DONE), max: WEIGHT_DONE },
  ];
  return { parts, isNew: fresh, value: fresh ? FIRST_SCORE : parts.reduce((t, p) => t + p.got, 0) };
}

/**
 * O que a missão tem de dado da pessoa. É a lista do que ENTRA na cópia: campo novo só sai quando alguém o puser aqui.
 * Ficam de fora a taxa que a empresa paga, o código, quem publicou e o recado, que pode citar alguém. Igual à cópia da API.
 */
const COPIED = ["id", "role", "place", "unit", "address", "km", "date", "start", "hours", "rate", "bonus", "needs", "perks", "seats", "opensOn", "canceled", "ruleVersion"];
const onlyOwn = (m) => Object.fromEntries(COPIED.filter((k) => m[k] !== undefined).map((k) => [k, m[k]]));
/** Cópia dos dados da pessoa: nada da empresa, de outras pessoas, nem o código da loja. */
export const ownCopy = ({ worker, missions, next, paid, advances = [], cancels = [], pause = null, holds = [] }) => ({
  perfil: worker,
  missoes: mineOf(missions).map(({ m, me }) => ({ ...onlyOwn(m), minhaParte: me })),
  proximoRepasse: next, repasses: paid, antecipacoes: advances, cancelamentos: cancels, suspensao: pause, valoresRetidos: holds,
});

/** O que dizer sem missão para reservar. "Todas reservadas" só quando há mesmo missão lotada. */
export const noMissions = (full, day) => ({
  title: full ? `Todas as missões ${day ? "deste dia " : ""}já foram reservadas.` : `Nenhuma missão ${day ? "neste dia" : "aberta agora"}.`,
  text: "Fique de olho no aplicativo! As empresas publicam missões a qualquer hora. Esteja pronto para reservar a sua assim que sair.",
});
