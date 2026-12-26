/**
 * Fila do que foi feito sem internet. A tela muda na hora; o envio sai sozinho
 * quando a conexão volta, com o horário em que a pessoa agiu.
 * Entram só as ações que ninguém mais disputa. Reservar, publicar, cancelar e
 * mexer com dinheiro pedem internet (needNet), porque a resposta depende dos outros.
 * A API pode recusar (a missão foi cancelada, o prazo passou): o item sai da fila e a pessoa vê o motivo.
 * Com a API, services/live/ligar.js entrega cada item, e o item leva a área e a conta de quem fez: em um aparelho com duas contas, ninguém manda pelo outro.
 */
import { conflictOf, getTrouble } from "@/services/trouble";

const KEY = "ponto.fila";
const REFUSED = "ponto.recusadas";
const NAMES = {
  confirmPresence: "Presença", checkIn: "Check-in", checkOut: "Check-out", checkInManual: "Chegada sem código", reportHours: "Horários", rateStore: "Avaliação", finishTraining: "Curso", warnLate: "Aviso de atraso",
  reportDenied: "Entrada negada", justify: "Justificativa", answerExtra: "Hora extra", appealHold: "Contestação", settleIssue: "Horários", acceptOffer: "Horários", askReview: "Pedido de revisão",
  confirmHours: "Horas confirmadas", markAbsent: "Falta", undoAbsent: "Falta desfeita", ratePerson: "Avaliação", letIn: "Entrada liberada", letOut: "Saída registrada", fillHours: "Horários", proposeHours: "Horários", offerExtra: "Hora extra", answerDenied: "Resposta", toggleFavorite: "Favorito", toggleBlock: "Bloqueio",
};
const EMPTY = [];
let list = null;
let added = false;
let n = 0;
const subs = new Set();
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || EMPTY; } catch { return EMPTY; } };
const save = (next) => { list = next; try { if (next.length) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch {} subs.forEach((f) => f()); };
const loadRefused = () => { try { return JSON.parse(localStorage.getItem(REFUSED)) || EMPTY; } catch { return EMPTY; } };
let refused = null;
const saveRefused = (next) => { refused = next; try { if (next.length) localStorage.setItem(REFUSED, JSON.stringify(next)); else localStorage.removeItem(REFUSED); } catch {} subs.forEach((f) => f()); };
let shownRefused = EMPTY;
export function getRefused() { const all = (refused ??= loadRefused()); if (!owner) return all; const part = all.filter(owner); if (part.length !== shownRefused.length || part.some((x, i) => x !== shownRefused[i])) shownRefused = part.length ? part : EMPTY; return shownRefused; }
export const clearRefused = () => saveRefused(owner ? (refused ?? loadRefused()).filter((i) => !owner(i)) : EMPTY);
export const actionName = (name) => NAMES[name] || "Ação";
const onStorage = (e) => { if (e.key === REFUSED) { refused = loadRefused(); subs.forEach((f) => f()); } if (e.key === KEY) { list = load(); subs.forEach((f) => f()); } };
let owner = null; // com a API, diz se o item é da conta que está aberta agora
let shown = EMPTY;
/** O que espera para sair. Com a API, só o da conta de agora; o de outra conta fica guardado até ela voltar. */
export function getQueue() {
  const all = (list ??= load());
  if (!owner) return all;
  const part = all.filter(owner);
  if (part.length !== shown.length || part.some((x, i) => x !== shown[i])) shown = part.length ? part : EMPTY; // o mesmo objeto enquanto nada muda
  return shown;
}
/** Com a API: põe na fila com a conta e a chave que evitam mandar pelo outro ou duas vezes. */
export function enqueue(name, args, more) { save([...(list ?? load()), { name, args, at: new Date().toISOString(), ...more }]); added = true; }
export const noQueue = () => EMPTY;
export function subscribe(fn) {
  if (!subs.size) window.addEventListener("storage", onStorage);
  subs.add(fn);
  return () => { subs.delete(fn); if (!subs.size) window.removeEventListener("storage", onStorage); };
}

/** Envolve uma ação: sem internet, ela vale aqui e entra na fila. */
export const queued = (name, run) => Object.assign((...args) => {
  const result = run(...args);
  if (typeof navigator !== "undefined" && !navigator.onLine) { save([...getQueue(), { id: `${Date.now()}-${n++}`, name, args, at: new Date().toISOString() }]); added = true; }
  return result;
}, { queued: true });
/** Acabou de entrar algo na fila? Vale uma vez: é para o aviso na tela contar. */
export const justQueued = () => { const was = added; added = false; return was; };
/** "Check-in, Avaliação e mais 3" */
export function describe(items) {
  const names = [...new Set(items.map((i) => actionName(i.name)))];
  return names.length > 3 ? `${names.slice(0, 2).join(", ")} e mais ${names.length - 2}` : names.join(", ").replace(/, ([^,]*)$/, " e $1");
}

let deliver = async ({ name }) => { if (getTrouble() === "fila") throw conflictOf(name); };
/** Quem entrega com a API ligada, e de quem é cada item: services/live/ligar.js. */
export const setDeliver = (send, isMine) => { deliver = send; owner = isMine; };
/** 4xx é decisão, não adianta repetir. 401 e 429 passam, e também o envio que outra aba já começou: a fila espera. */
const final = (e) => e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429 && e.code !== "em-andamento";
let sending = false;
/** Envia em ordem. "Com internet" do aparelho pode ser só o Wi-Fi sem sinal: confere antes. Devolve quantas saíram. */
export async function flush() {
  if (sending || !navigator.onLine || !getQueue().length) return 0;
  sending = true;
  let sent = 0;
  try {
    await fetch("/api/avisos", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    while (getQueue().length) {
      const [item] = getQueue();
      try { await deliver(item); sent += 1; } catch (e) { if (!final(e)) throw e; saveRefused([...(refused ??= loadRefused()), { id: item.id, name: item.name, at: item.at, why: e.message, ...(item.conta && { area: item.area, conta: item.conta }) }]); }
      save((list ?? load()).filter((i) => i !== item && i.id !== item.id));
    }
  } catch {} finally { sending = false; }
  return sent;
}
