/**
 * `store.save({...})` com a API: cada campo vai para o endereço dele, e a tela não sabe.
 * A mudança aparece na hora. Dentro de act(), a tela espera e mostra o erro; fora, a recusa desfaz e avisa.
 *
 *   { of: ["foto", "fotoBase", "fotoCorte"], area: "autonomo", run: async (call, patch, before) => { ... } }
 *   { of: ["bloqueados"], send: ({ bloqueados }) => ["PUT", "/autonomo/agenda", { bloqueados }] }
 *
 * send(patch, before) recebe só os campos do grupo, e devolve null quando não há o que mandar. Lista inteira vira um pedido por item em `run`.
 * later: true vale sem internet. Fica guardado e sai sozinho, sem entrar na conta de "ações esperando".
 */
import { FIELDS } from "@/services/live/acoes";
import { accountNow, hold, onFresh, refresh } from "@/services/live/base";
import { attempt, watch } from "@/services/live/ligar";

const WAITING = "ponto.ajustes.fila"; // { "conta": { campo: valor } }
const read = () => { try { return JSON.parse(localStorage.getItem(WAITING)) ?? {}; } catch { return {}; } };
const write = (v) => { try { if (Object.keys(v).length) localStorage.setItem(WAITING, JSON.stringify(v)); else localStorage.removeItem(WAITING); } catch {} };
const groupOf = (area, k) => FIELDS.find((g) => g.of.includes(k) && (!g.area || g.area === area));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const lines = {}; // um grupo por vez: dois toques seguidos na mesma chave não podem chegar trocados
function inLine(key, work) { const p = (lines[key] ?? Promise.resolve()).catch(() => {}).then(work); lines[key] = p; return p; }

const put = (patch) => (s) => ({ ...s, settings: { ...s.settings, ...patch } });

/** Devolve true, como o aparelho com espaço. A recusa chega depois, pelo act() ou pelo aviso. */
export function saveLive(area, patch, now) {
  const jobs = new Map(), unknown = [];
  for (const [k, v] of Object.entries(patch)) {
    if (same(v, now[k])) continue;
    const g = groupOf(area, k);
    if (g) jobs.set(g, { ...jobs.get(g), [k]: v }); else unknown.push(k);
  }
  if (unknown.length) { console.error(`Campo sem ligação com a API: ${unknown.join(", ")}. Falta em services/live/acoes/.`); watch(Promise.reject(Object.assign(new Error("Esta parte ainda não está pronta."), { code: "nao-ligado", status: 501 })), area); return true; }
  for (const [group, part] of jobs) {
    const h = hold(area, put(part)), before = { ...now };
    watch(inLine(`${area} ${group.of[0]}`, async () => {
      try {
        if (!navigator.onLine) throw Object.assign(new Error("Sem internet. Nada mudou. Tente de novo quando a conexão voltar."), { code: "sem-rede" });
        await attempt(area, group.of[0], group, [part, before]);
        await h.settle();
      } catch (e) {
        if (e.code === "sem-rede" && group.later) { const all = read(), who = accountNow(area); write({ ...all, [who]: { ...all[who], ...part } }); await h.settle(false); return; }
        h.drop();
        throw e;
      }
    }), area);
  }
  return true;
}
/** "Restaurar" de Configurações: a API apaga as escolhas e guarda os dados da pessoa. */
export function restoreLive(area) {
  watch(attempt(area, "restaurar", { send: () => ["POST", "/conta/preferencias/restaurar"] }, []).then(() => refresh(area)), area);
  return true;
}
/** Voltou a internet: manda o que ficou guardado desta conta, antes de a tela mostrar o valor velho. */
onFresh((area, { settings }) => {
  const who = accountNow(area), { [who]: patch, ...rest } = read();
  if (!who || !patch) return;
  write(rest);
  saveLive(area, patch, settings);
});
