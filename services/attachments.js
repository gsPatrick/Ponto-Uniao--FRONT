/**
 * Anexos das conversas. Na demonstração, o conteúdo fica no IndexedDB deste aparelho: o localStorage guarda só { id, tipo, nome, tamanho }.
 * Com a API: POST /suporte/anexos, PUT no endereço devolvido e, ao abrir, GET com a sessão. Nunca um endereço público.
 */
import { typeOf } from "@/lib/attach";
import { act } from "@/services/act";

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

/** Envia um arquivo já preparado. onProgress recebe de 0 a 1. Cancelar pelo signal lança AbortError. */
export async function sendAttachment(file, { onProgress, signal } = {}) {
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
  const row = memory.get(id) ?? await box("readonly", (s) => s.get(id)).catch(() => null);
  return row ? new File([row.blob], row.nome, { type: row.tipo }) : null;
}
export async function dropAttachments(ids) {
  ids.forEach((id) => memory.delete(id));
  if (ids.length) await box("readwrite", (s) => { let r; ids.forEach((id) => { r = s.delete(id); }); return r; }).catch(() => {});
}
/** A folha fechou sem enviar. Espera um pouco: se a mensagem estava saindo, os arquivos são dela. */
export async function dropUnsent(ids) {
  if (!ids.length) return;
  await wait(4000);
  const used = Object.values(localStorage).join(" ");
  await dropAttachments(ids.filter((id) => !used.includes(id)));
}
/** Tira o que nenhuma conversa guardada usa mais: pedido apagado, conta excluída ou folha fechada no meio. */
export async function sweepAttachments(age = LOST) {
  const rows = await box("readonly", (s) => s.getAll()).catch(() => []);
  if (!rows.length) return;
  const used = Object.values(localStorage).join(" ");
  await dropAttachments(rows.filter((r) => Date.now() - r.em >= age && !used.includes(r.id)).map((r) => r.id));
}
