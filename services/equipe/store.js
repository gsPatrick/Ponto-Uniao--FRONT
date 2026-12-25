/**
 * O que a equipe fez no painel, guardado neste aparelho. Os exemplos não são copiados: só a diferença fica aqui.
 * mudou: { [id]: campos novos }   guardados: itens das outras áreas já resolvidos   registro: quem fez o quê, e quando
 */
import { clock, monthKey, today } from "@/lib/missions";

const KEY = "ponto.equipe";
const EMPTY = { tamanho: "normal", mudou: {}, guardados: [], extras: [], registro: [], quem: "Equipe" };
const MAX_LOG = 400;
let state = null;
const subs = new Set();
const load = () => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return EMPTY; } };
const tell = () => subs.forEach((fn) => fn());
const onStorage = (e) => { if (e.key === KEY) { state = load(); tell(); } };
export const getTeam = () => (state ??= load());
export function saveTeam(patch) {
  const next = { ...getTeam(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { throw Object.assign(new Error("Este aparelho está sem espaço livre. Nada mudou."), { code: "sem-espaco" }); }
  state = next;
  tell();
}
export function subscribeTeam(fn) {
  if (!subs.size) window.addEventListener("storage", onStorage);
  subs.add(fn);
  return () => { subs.delete(fn); if (!subs.size) window.removeEventListener("storage", onStorage); };
}
export const nowText = () => { const d = new Date(); return `${today()}T${clock(d.getHours() + d.getMinutes() / 60)}`; };
/** Muda itens e registra a ação, tudo de uma vez. kept: cópia de um item das outras áreas; gain: o que entrou para o Ponto União. */
export function record(acao, alvo, detalhe, changes = {}, { kept, gain } = {}) {
  const s = getTeam();
  const mudou = { ...s.mudou };
  Object.entries(changes).forEach(([id, c]) => { mudou[id] = { ...mudou[id], ...c }; });
  saveTeam({
    mudou, ...(kept && { guardados: [kept, ...s.guardados.filter((g) => g.id !== kept.id)] }), ...(gain && { extras: [...s.extras, { mes: monthKey(today()), ...gain }] }),
    registro: [{ id: `lo${Date.now()}-${s.registro.length}`, em: nowText(), quem: s.quem, acao, alvo, detalhe }, ...s.registro].slice(0, MAX_LOG),
  });
}
export const resetTeam = (tamanho = "normal") => saveTeam({ ...EMPTY, tamanho });

/* Entrada de demonstração. Com a API, quem responde é ela. */
const DOOR = "ponto.equipe.sessao";
export const WRONG = "errada123"; // a senha que mostra a recusa
export const isInside = () => { try { return !!localStorage.getItem(DOOR); } catch { return false; } };
export async function enterTeam({ email, password }) {
  await new Promise((r) => setTimeout(r, 700));
  if (password === WRONG) throw Object.assign(new Error("E-mail ou senha incorretos."), { code: "credenciais", status: 422 });
  try { localStorage.setItem(DOOR, email.trim().toLowerCase()); } catch {}
}
export const leaveTeam = () => { try { localStorage.removeItem(DOOR); } catch {} };
