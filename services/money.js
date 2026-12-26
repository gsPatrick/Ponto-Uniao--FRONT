/**
 * O dinheiro da pessoa que depende da loja, do banco ou da nossa equipe: chave Pix, contestações, gastos e planilhas.
 * Os dados têm o formato da API: com ela, cada ação segue o que está em services/live/acoes/autonomo.js.
 *
 * Pix: { id, date, total, fee, items, early, situacao: "enviando" | "pago" | "falhou", paidOn, motivo, chave, idBanco, fimAFim, credito }
 * contestados: { id, pix, item, motivo, texto, data, situacao: "analise" | "aceita" | "negada", resposta, credito }
 */
import download from "@/lib/download";
import { addDays, clock, today } from "@/lib/missions";
import statement from "@/lib/statement";
import { link } from "@/services/live/ligar";
import { editData, getSnapshot } from "@/services/missions";
import { workerStore } from "@/services/settings";

const refuse = (code, message, status) => Object.assign(new Error(message), { code, status });
/** Neste aparelho pode faltar espaço; na API, quem responde é ela. */
export function keep(patch) { if (!workerStore.save(patch)) throw refuse("sem-espaco", "Sem espaço neste aparelho. Libere um pouco e tente de novo.", 507); }
const list = (id) => workerStore.get()[id];

/** A API confere a senha e esconde a chave na resposta. */
export const saveKey = link("saveKey", ({ tipo, chave }) => keep({ pix: chave, pixTipo: tipo }));

export const contestEarning = link("contestEarning", (fields) => keep({ contestados: [{ id: `c${Date.now()}`, ...fields, data: today(), situacao: "analise", resposta: "", credito: null }, ...list("contestados")] }));
export const withdrawEarning = link("withdrawEarning", (id) => keep({ contestados: list("contestados").filter((c) => c.id !== id) }));

export const saveCost = link("saveCost", (cost) => keep({ gastos: [...list("gastos").filter((g) => g.id !== cost.id), { ...cost, id: cost.id || `g${Date.now()}` }] }));
export const removeCost = link("removeCost", (id) => keep({ gastos: list("gastos").filter((g) => g.id !== id) }));

export function exportStatement(name, pixes) { download(`ponto-uniao-${name}.csv`, `\ufeff${statement(pixes)}`, "text/csv;charset=utf-8"); }

/* Situações de exemplo, para Simular. */
const tell = (title, text) => { const d = new Date(); return { id: `e${Date.now()}`, to: "voce", must: true, title, text, at: `${today()}T${clock(d.getHours() + d.getMinutes() / 60)}` }; };
const last = (paid, change) => paid.map((w, i) => (i === paid.length - 1 ? change(w) : w));
const plain = ({ situacao, ...w }) => w;
/** "enviando", "falhou" ou "" conforme o Pix de exemplo. */
export const pixCase = (data) => (data.falhou ? "falhou" : [...(data.advances || []), data.paid.at(-1)].some((p) => p?.situacao === "enviando") ? "enviando" : "");
/** A equipe respondeu os antecipados que esperavam: enviado, ou devolvido, e aí o valor volta para a pessoa. */
const answer = (kind, list = []) => (kind === "falhou" ? list.filter((a) => a.situacao !== "enviando") : list.map((a) => (kind || a.situacao !== "enviando" ? a : { ...a, situacao: "pago" })));
export const demoPix = (kind) => editData((s) => ({
  advances: answer(kind, s.advances),
  paid: last(s.paid, (w) => (kind === "enviando" ? { ...w, situacao: "enviando" } : plain(w))),
  falhou: kind === "falhou" ? { id: "pix-falhou", date: today(), total: s.next.items.reduce((t, i) => t + i.pay, 0), fee: 0, early: true, items: [], situacao: "falhou", motivo: "O banco não encontrou esta chave.", chave: workerStore.get().pix } : null,
  ...(kind === "falhou" && { events: [tell("Seu Pix foi devolvido", "Confira a sua chave Pix em Ganhos. O valor não se perdeu."), ...(s.events || [])] }),
}));
/** Só uma parte do último Pix voltou: ele fica com o que a pessoa recebeu, e o resto é outro ganho da mesma missão, com id e key próprios. */
const BACK = "voltou-exemplo";
export const partBack = (data) => data.next.items.some((i) => i.id === BACK);
export const demoPartBack = (on) => editData((s) => {
  const old = s.next.items.find((i) => i.id === BACK);
  if (on === !!old || !s.paid.length) return {};
  const [i, ...rest] = s.paid.at(-1).items, mission = i.mission || `${BACK}-missao`, half = Math.round(i.pay * 50) / 100;
  const first = on ? { ...i, mission, pay: i.pay - half } : { ...i, pay: i.pay + old.pay };
  const back = { id: BACK, key: BACK, mission, role: i.role, place: i.place, date: i.date, pay: half, note: "Voltou de um Pix" };
  return { paid: last(s.paid, (w) => ({ ...w, items: [first, ...rest] })), next: { ...s.next, items: on ? [...s.next.items, back] : s.next.items.filter((x) => x.id !== BACK) } };
});
/** Valor retido que terminou com desconto. */
export const demoDiscount = (on) => editData((s) => {
  const i = s.paid.at(-1)?.items[0];
  return { descontados: on && i ? [{ id: "desconto", key: `${i.date}-${i.role}-${i.place}`, role: i.role, place: i.place, date: i.date, value: i.pay - 18, discount: 18, reason: "Uma hora ficou sem registro.", on: addDays(today(), -2), freed: today(), stage: "descontado", text: "" }] : [] };
});
const SAMPLES = ["exemplo-aceita", "exemplo-negada"];
export const hasAnswers = (s) => s.contestados.some((c) => SAMPLES.includes(c.id));
/** Contestações já respondidas pela equipe: uma aceita, com crédito, e uma negada. */
export function demoAnswers(on) {
  const items = getSnapshot().paid.flatMap((w) => w.items.map((item) => ({ item, pix: w.date })));
  const [a, b = a] = items;
  const rest = list("contestados").filter((c) => !SAMPLES.includes(c.id));
  if (!on || !a) return keep({ contestados: rest });
  keep({ contestados: [
    { id: SAMPLES[0], ...a, motivo: "Horas a menos", texto: "", data: addDays(today(), -4), situacao: "aceita", resposta: "A loja confirmou que você ficou uma hora a mais.", credito: 18 },
    { id: SAMPLES[1], ...b, motivo: "Valor por hora errado", texto: "", data: addDays(today(), -9), situacao: "negada", resposta: "O valor da hora é o que estava na missão quando você reservou.", credito: null },
    ...rest,
  ] });
}
