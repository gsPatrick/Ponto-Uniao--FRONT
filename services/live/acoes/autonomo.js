/** Área do autônomo: missões, ganhos, perfil, cursos, camiseta e Comunidade. Frente 2. Formato em ./index.js. */
import { getQueue } from "@/lib/outbox";
import { nowAt } from "@/lib/missions";
import { complete, longScreens } from "@/services/live/autonomo-retrato";
import { baseNow } from "@/services/live/base";
import { communityActions, communityScreens } from "@/services/live/comunidade";
import { DOCS } from "@/services/live/documentos";
import { firstPage, next, pagesOf, src } from "@/services/live/endereco";
import { sendTo } from "@/services/live/enviar";
import { resource } from "@/services/live/espiar";

const AREA = "autonomo", ME = "voce", nothing = () => undefined;
const at = (id, end = "") => `/missoes/${id}${end}`;
const meIn = (m) => m?.people.find((p) => p.id === ME);
/** Troca só a parte da pessoa naquela missão. */
const edit = (id, change) => (s) => ({ ...s, missions: s.missions.map((m) => (m.id === id ? { ...m, people: m.people.map((p) => (p.id === ME ? { ...p, ...change(m, p) } : p)) } : m)) });
/**
 * Sem internet, a mudança já aparece; com internet, a tela espera a resposta, e o motivo da recusa tem onde ficar.
 * Depois que sai da fila, ela segue na tela até a leitura nova chegar.
 */
const shown = new Set();
const waits = (name, id) => { const key = `${name} ${id}`; if (getQueue().some((i) => i.name === name && i.args[0] === id)) shown.add(key); return shown.has(key); };
const queued = (name, send, change) => ({ send, now: (s, id, ...args) => (waits(name, id) ? edit(id, (m, p) => change(m, p, ...args))(s) : s), back: (r, id) => { shown.delete(`${name} ${id}`); } });
const mission = (name, end, body, change) => queued(name, (id, ...args) => ["POST", at(id, end), body?.(...args)], change);

/** O pedido pode virar mais de um Pix. A tela mostra a soma, com a taxa e o prazo que a API confirmou. */
const sumOf = (pix, items) => { const all = [pix, ...(pix?.outros ?? [])].filter(Boolean), got = all.flatMap((p) => p.items ?? []); return { ...pix, items: got.length ? got : items, fee: all.reduce((t, p) => t + (p.fee ?? 0), 0) }; };

export default {
  /* Missões */
  reserve: { send: (id, seen) => ["POST", at(id, "/reserva"), seen ? { ruleVersion: seen } : {}], back: (r, id, seen, before) => { before?.(); } },
  cancelReservation: { send: (id) => ["DELETE", at(id, "/reserva")], back: nothing },
  checkCode: { refresh: false, send: (id, code) => ["POST", at(id, "/codigo"), { code, uso: meIn(baseNow(AREA)?.missions.find((m) => m.id === id))?.status === "presente" ? "saida" : "entrada" }], back: nothing },
  confirmPresence: mission("confirmPresence", "/presenca", null, () => ({ status: "confirmada" })),
  checkIn: mission("checkIn", "/entrada", (code, posicao) => ({ code, ...(posicao && { posicao }) }), (m) => ({ status: "presente", in: nowAt(m) })),
  checkInManual: mission("checkInManual", "/entrada", (posicao) => ({ manual: true, ...(posicao && { posicao }) }), (m) => ({ status: "presente", manual: true, in: nowAt(m) })),
  checkOut: mission("checkOut", "/saida", (code, posicao) => ({ code, ...(posicao && { posicao }) }), (m) => ({ status: "finalizada", out: nowAt(m) })),
  shareWhere: { refresh: false, send: (id, spot) => ["POST", at(id, "/posicao"), spot], back: (r) => r },
  reportHours: mission("reportHours", "/horarios", ({ from, to, outDay, reason, text }) => ({ from, to, ...(outDay && { outDay }), reason, text }), (m, p, report) => ({ status: "analise", issue: { on: m.date, ...report, stage: "loja" } })),
  acceptOffer: mission("acceptOffer", "/horarios/aceitar", null, () => ({ status: "finalizada" })),
  askReview: mission("askReview", "/horarios/revisao", null, (m, p) => ({ issue: { ...p.issue, stage: "revisao" } })),
  warnLate: mission("warnLate", "/atraso", (minutes) => ({ minutes }), (m, p, minutes) => ({ late: minutes })),
  reportDenied: mission("reportDenied", "/negada", ({ reason, text }) => ({ reason, text }), (m, p, { reason, text }) => ({ status: "barrada", denied: { reason, text, on: m.date, stage: "loja" } })),
  answerExtra: mission("answerExtra", "/extra/resposta", (ok) => ({ ok }), (m, p, ok) => ({ extra: { ...p.extra, stage: ok ? "aceita" : "recusada" } })),
  rateStore: mission("rateStore", "/avaliacao-loja", (stars, text = "") => ({ stars, text }), (m, p, stars, text = "") => ({ storeRating: stars, storeText: text })),
  justify: { send: (appeal) => (appeal ? ["PUT", "/autonomo/suspensao/justificativa", { reason: appeal.reason, text: appeal.text ?? "" }] : ["DELETE", "/autonomo/suspensao/justificativa"]), back: nothing },
  /* Ganhos */
  advance: { send: (items, seen) => ["POST", "/autonomo/antecipacoes", { missoes: [...new Set(items.map((i) => i.mission))], ...(seen && { visto: { fee: seen.fee, ate: seen.until } }) }], back: sumOf },
  saveKey: { send: ({ tipo, chave, senha }) => ["PUT", "/autonomo/pix", { tipo, chave, senha }], back: nothing },
  contestEarning: { send: ({ pix, item, motivo, texto }) => ["POST", "/autonomo/contestacoes", { mission: item.mission, ...(pix && { pix }), motivo, texto }], back: nothing },
  withdrawEarning: { send: (id) => ["DELETE", `/autonomo/contestacoes/${id}`], back: nothing },
  appealHold: { send: (id, text) => ["POST", `/autonomo/retidos/${id}/contestar`, { text }], now: (s, id, text) => (waits("appealHold", id) ? { ...s, holds: s.holds.map((h) => (h.id === id ? { ...h, stage: "contestado", text } : h)) } : s), back: (r, id) => { shown.delete(`appealHold ${id}`); } },
  saveCost: { send: ({ id, tipo, valor, data, nota = "" }) => [id ? "PATCH" : "POST", `/autonomo/gastos${id ? `/${id}` : ""}`, { tipo, valor, data, nota }], back: nothing },
  removeCost: { send: (id) => ["DELETE", `/autonomo/gastos/${id}`], back: nothing },
  /* Perfil */
  sendContactCode: { refresh: false, send: (id, value, senha) => ["POST", "/conta/contato", { [id]: value, senha }], back: nothing },
  confirmContact: { send: (id, value, code) => ["POST", "/conta/contato/confirmar", { code }], back: nothing },
  contestReview: { send: ({ id }, motivo, texto) => ["POST", `/avaliacoes/${id}/contestacao`, { motivo, texto }], back: nothing },
  withdrawReview: { send: (id) => ["DELETE", `/avaliacoes/${id}/contestacao`], back: nothing },
  finishTraining: { send: (id) => ["POST", `/cursos/${id}/concluir`], back: nothing },
  finishLesson: { refresh: false, send: (course, lesson) => ["POST", `/cursos/${course}/aulas/${lesson}/concluir`], back: nothing },
  joinClass: { send: (id) => ["POST", `/cursos/turmas/${id}/inscricao`], back: nothing },
  leaveClass: { send: (id) => ["DELETE", `/cursos/turmas/${id}/inscricao`], back: nothing },
  sendWorkCard: { run: async (call, { funcoes, arquivo }) => { const { id } = await sendTo(AREA, ["POST", "/cursos/carteira"], arquivo); await call("POST", "/cursos/carteira/confirmar", { arquivo: id, funcoes }); } },
  // pix: { file, total }. Sem ele, a camiseta é de graça.
  orderShirt: { run: async (call, tamanho, modo, pix) => { const sent = pix && await sendTo(AREA, ["POST", "/autonomo/camiseta/comprovante"], pix.file); await call("POST", "/autonomo/camiseta", { tamanho, modo, ...(sent && { comprovante: sent.id, total: pix.total }) }); } },
  sendShirtPhoto: { run: async (call, foto) => { const { id } = await sendTo(AREA, ["POST", "/autonomo/camiseta/foto"], foto); await call("POST", "/autonomo/camiseta/foto/confirmar", { arquivo: id }); } },
  cancelShirt: { send: () => ["DELETE", "/autonomo/camiseta"], back: nothing },
  sendTip: { send: (texto) => ["POST", "/comunidade/dicas", { texto }], back: nothing },
  withdrawTip: { send: (id) => ["DELETE", `/comunidade/dicas/${id}`], back: nothing },
  ...communityActions,
};

/** A tela guarda a lista inteira; a API recebe um pedido por item que entrou ou saiu. */
async function each(call, path, now = [], before = []) {
  for (const id of now.filter((x) => !before.includes(x))) await call("PUT", `${path}/${id}`);
  for (const id of before.filter((x) => !now.includes(x))) await call("DELETE", `${path}/${id}`);
}
const marks = (key, path) => ({ area: AREA, of: [key], run: (call, patch, before) => each(call, path, patch[key], before[key]) });
const idsOf = (l = []) => l.map((x) => x.id);
const cropOf = ({ x, y, z, r }) => ({ x, y, z, r });
async function photo(call, patch, before) {
  if (patch.foto === "") return call("DELETE", "/conta/foto");
  const crop = cropOf(patch.fotoCorte ?? before.fotoCorte);
  if (!patch.fotoBase || patch.fotoBase.src === before.fotoBase?.src) return call("PATCH", "/conta/foto", crop); // a mesma foto, só com outro corte
  return call("PUT", `/conta/foto?${new URLSearchParams(crop)}`, await (await fetch(patch.fotoBase.src)).blob());
}
export const fields = [
  { area: AREA, of: ["apelido", "bio", "experiencias", "transporte", "contatoNome", "contatoTelefone", "endereco", "enderecoPartes", "cep"], send: ({ endereco, ...patch }) => ["PATCH", "/autonomo/perfil", patch.enderecoPartes || endereco === undefined ? patch : { ...patch, endereco }] },
  { area: AREA, of: ["bloqueados"], send: ({ bloqueados }) => ["PUT", "/autonomo/agenda", { bloqueados }] },
  { area: AREA, of: ["foto", "fotoBase", "fotoCorte"], run: photo },
  marks("salvas", "/autonomo/salvas"), marks("aviseMe", "/autonomo/avise-me"),
  { area: AREA, of: ["lojasEscondidas", "lojasBloqueadas"], run: async (call, { lojasEscondidas: now }, { lojasEscondidas: before }) => { if (now) await each(call, "/autonomo/lojas-escondidas", idsOf(now), idsOf(before)); } },
  { area: AREA, of: ["mural"], run: async (call, { mural }, before) => {
    const now = mural?.reacoes ?? {}, old = before.mural?.reacoes ?? {};
    for (const id of new Set([...Object.keys(now), ...Object.keys(old)])) if (now[id] !== old[id]) await call("PUT", `/comunidade/dicas/${id}/reacao`, { reacao: now[id] ?? "" });
  } },
  { area: AREA, of: ["vida"], send: ({ vida: { tipo, salvas } }) => ["PATCH", "/autonomo/vida", { tipo, salvas }] },
];

/* As avaliações chegam em páginas; a primeira basta para abrir o Perfil. */
const REVIEWS = resource((from) => `/autonomo/avaliacoes?limite=50${next(from)}`), MOST = 20;
export const reads = { reviews: () => pagesOf(REVIEWS, MOST).map((r) => ({ ...r, foto: src(r.foto) })) };
export const more = { autonomo: complete };
export const screens = { ...longScreens, ...communityScreens, "/autonomo/documentos": [...longScreens["/autonomo/documentos"], DOCS], "/autonomo/perfil": [firstPage(REVIEWS), DOCS] };
