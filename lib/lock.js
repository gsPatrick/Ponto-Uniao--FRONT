/**
 * O código do aplicativo: 4 números que a pessoa cria para ninguém abrir a conta dela com o celular destravado na mão.
 * Vale só neste aparelho e funciona sem internet. Fica guardado embaralhado, nunca como foi digitado.
 * Não substitui a senha: quem esquece, ou erra demais, sai da conta e entra de novo com ela.
 */
const CODE = "ponto.codigo.", OPEN = "ponto.aberto.", LATER = "ponto.codigo-depois.";
export const SIZE = 4;
export const TRIES = 5;
const MOVE = 30_000; // trocar de página recarrega o documento: isso não é sair
const PICK = 5 * 60_000; // tirar a foto ou escolher o arquivo do comprovante também não
/** Quanto tempo fora até pedir de novo, em minutos. */
export const WAITS = [["0", "Sempre ao sair"], ["1", "1 minuto fora"], ["5", "5 minutos fora"], ["15", "15 minutos fora"]];

const read = (id) => { try { return JSON.parse(localStorage.getItem(CODE + id)); } catch { return null; } };
const write = (id, v) => { try { localStorage.setItem(CODE + id, JSON.stringify(v)); return true; } catch { return false; } };
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
async function scramble(code, salt) {
  const text = new TextEncoder(), key = await crypto.subtle.importKey("raw", text.encode(code), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode(salt), iterations: 150_000 }, key, 256));
}

export const canLock = () => !!globalThis.crypto?.subtle;
export const hasCode = (id) => !!read(id)?.hash;
export const waitOf = (id) => read(id)?.wait ?? "0";
export const setWait = (id, wait) => { const c = read(id); return !!c && write(id, { ...c, wait }); };
export const triesLeft = (id) => Math.max(0, TRIES - (read(id)?.wrong ?? 0));
/** Fácil de adivinhar: todos iguais ou em sequência. */
export const isWeak = (code) => /^(\d)\1+$/.test(code) || "0123456789".includes(code) || "9876543210".includes(code);

export async function setCode(id, code, wait = waitOf(id)) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  if (!write(id, { salt, hash: await scramble(code, salt), wait, wrong: 0 })) return false;
  opened(id);
  return true;
}
/** Confere e conta o erro. Depois de TRIES erros nem o código certo abre. */
export async function checkCode(id, code) {
  const c = read(id);
  if (!c || !triesLeft(id)) return false;
  write(id, { ...c, wrong: (c.wrong ?? 0) + 1 }); // conta antes: fechar no meio não dá tentativa de graça
  if (await scramble(code, c.salt) !== c.hash) return false;
  write(id, { ...c, wrong: 0 });
  return true;
}
export const dropCode = (id) => { try { localStorage.removeItem(CODE + id); sessionStorage.removeItem(OPEN + id); } catch {} };

/* O convite para criar. */
export const askedLater = (id) => { try { return !!localStorage.getItem(LATER + id); } catch { return true; } };
/** Sem código e sem ter dito "agora não" desde que entrou na conta. */
export const wantsCode = (id) => canLock() && !hasCode(id) && !askedLater(id);
export const askLater = (id) => { try { localStorage.setItem(LATER + id, "1"); } catch {} };
/** Outra pessoa pode entrar neste aparelho: nem o código nem o "agora não" passam para ela. */
export const forgetCode = (id) => { dropCode(id); try { localStorage.removeItem(LATER + id); } catch {} };

/* Aberto ou trancado. OPEN vive só enquanto o aplicativo está aberto: "0" em uso, ou a hora em que a pessoa saiu. */
let picking = 0;
export const pickingFile = (now = Date.now()) => { picking = now + PICK; };
export function opened(id) { picking = 0; try { sessionStorage.setItem(OPEN + id, "0"); } catch {} }
export function shut(id) { try { sessionStorage.removeItem(OPEN + id); } catch {} }
/** Saiu da tela. Trancado continua trancado. */
export function left(id, now = Date.now()) { try { if (sessionStorage.getItem(OPEN + id) !== null) sessionStorage.setItem(OPEN + id, String(now)); } catch {} }
/** fresh: a página acabou de carregar; senão, a pessoa voltou para a mesma tela. */
export function mustAsk(id, { fresh = false, now = Date.now() } = {}) {
  if (!hasCode(id)) return false;
  let at = null;
  try { at = sessionStorage.getItem(OPEN + id); } catch {}
  if (at === null) return true;
  if (at === "0") return false;
  if (!fresh && now < picking) return false;
  const away = now - Number(at), wait = Number(waitOf(id)) * 60_000;
  return away < 0 || away >= Math.max(wait, fresh ? MOVE : 0);
}
