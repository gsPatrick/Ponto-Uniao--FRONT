/**
 * Anexos das conversas. Na demonstração, o conteúdo fica no IndexedDB deste aparelho: o localStorage guarda só { id, tipo, nome, tamanho }.
 * Com a API: POST /suporte/anexos, PUT no endereço devolvido e, ao abrir, GET com a sessão. Nunca um endereço público.
 */
import { typeOf } from "@/lib/attach";
import { api, LIVE } from "@/lib/api";
import { act } from "@/services/act";
import { openFile } from "@/services/live/arquivo";
import { areaNow } from "@/services/live/base";
import { sendTo } from "@/services/live/enviar";

const DB = "ponto-anexos", BOX = "arquivos";
const LOST = 36e5; // sobra de uma hora sai na próxima visita
const memory = new Map(); // navegação anônima sem IndexedDB: vale até fechar
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const gone = () => Object.assign(new Error("cancelado"), { name: "AbortError" });

let opening;
const open = () => (opening ??= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(BOX, { keyPath: "id" });
  r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = null; }; ok(r.result); };
  r.onerror = r.onblocked = () => no(r.error);
}).catch((e) => { opening = null; throw e; }));
async function box(mode, work) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(BOX, mode), r = work(t.objectStore(BOX));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}

/** A equipe tem as próprias rotas: os anexos dela são de qualquer pedido. */
const place = (id = "") => `${areaNow() === "admin" ? "/equipe" : "/suporte"}/anexos${id && `/${id}`}`;
/** O navegador não conta quanto já subiu: a barra anda no pedido do lugar e no fim. */
async function sendLive(file, { onProgress, signal }) {
  onProgress?.(0.12);
  const { id } = await sendTo(areaNow(), ["POST", place(), { nome: file.name || "Foto" }], file);
  if (signal?.aborted) { dropAttachments([id]); throw gone(); }
  onProgress?.(1);
  return { id, tipo: typeOf(file), nome: file.name, tamanho: file.size };
}
/** Abre com a sessão de agora. Sem achar, é como na demonstração: null, e a tela diz que não está mais aqui. */
async function openLive({ id, nome }) {
  const file = await openFile(`/api/v1${place(id)}`).catch(() => null);
  return file && new File([file], nome, { type: file.type });
}
/** Envia um arquivo já preparado. onProgress recebe de 0 a 1. Cancelar pelo signal lança AbortError. */
export async function sendAttachment(file, { onProgress, signal } = {}) {
  if (LIVE) return act("sendAttachment", sendLive, file, { onProgress, signal });
  const step = async (to) => { if (signal?.aborted) throw gone(); onProgress?.(to); await wait(90); };
  for (const to of [0.12, 0.28, 0.45]) await step(to);
  await act("sendAttachment", async () => {}); // a falha simulada cai no meio do envio
  for (const to of [0.66, 0.84, 1]) await step(to);
  if (signal?.aborted) throw gone();
  const item = { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`, tipo: typeOf(file), nome: file.name, tamanho: file.size };
  const row = { id: item.id, em: Date.now(), nome: file.name, tipo: file.type, blob: file };
  try { await box("readwrite", (s) => s.put(row)); } catch (e) {
    if (e?.name === "QuotaExceededError") throw Object.assign(new Error("Este aparelho está sem espaço livre. O anexo não foi guardado."), { code: "sem-espaco" });
    memory.set(item.id, row);
  }
  return item;
}
/** O arquivo, para mostrar. null quando já não está neste aparelho. */
export async function openAttachment({ id, src, nome }) {
  if (src) return new File([decodeURIComponent(src.slice(src.indexOf(",") + 1))], nome, { type: "image/svg+xml" }); // desenho de exemplo
  if (LIVE) return openLive({ id, nome });
  const row = memory.get(id) ?? await box("readonly", (s) => s.get(id)).catch(() => null);
  return row ? new File([row.blob], row.nome, { type: row.tipo }) : null;
}
export async function dropAttachments(ids) {
  if (LIVE) return void ids.forEach((id) => api("DELETE", place(id), null, { area: areaNow() }).catch(() => {})); // já enviado: a API recusa e o guarda na conversa
  ids.forEach((id) => memory.delete(id));
  if (ids.length) await box("readwrite", (s) => { let r; ids.forEach((id) => { r = s.delete(id); }); return r; }).catch(() => {});
}
/** A folha fechou sem enviar. Espera um pouco: se a mensagem estava saindo, os arquivos são dela. */
export async function dropUnsent(ids) {
  if (!ids.length) return;
  if (LIVE) return dropAttachments(ids);
  await wait(4000);
  const used = Object.values(localStorage).join(" ");
  await dropAttachments(ids.filter((id) => !used.includes(id)));
}
/** Tira o que nenhuma conversa guardada usa mais: pedido apagado, conta excluída ou folha fechada no meio. */
export async function sweepAttachments(age = LOST) {
  if (LIVE) return; // quem limpa é a API
  const rows = await box("readonly", (s) => s.getAll()).catch(() => []);
  if (!rows.length) return;
  const used = Object.values(localStorage).join(" ");
  await dropAttachments(rows.filter((r) => Date.now() - r.em >= age && !used.includes(r.id)).map((r) => r.id));
}
