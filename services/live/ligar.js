/**
 * Liga uma ação à API sem mudar a tela. Em services/, no lugar de exportar a função da demonstração:
 *
 *   export const saveKey = link("saveKey", saveKeyNow);
 *
 * Sem a API, `link` devolve a própria função. Com ela, vale o que está em acoes/ com o mesmo nome:
 *
 *   saveKey: {
 *     send: ({ tipo, chave, senha }) => ["PUT", "/autonomo/pix", { tipo, chave, senha }],   // ou run: async (call, ...args)
 *     now: (s, { chave }) => ({ ...s, ... }),   // opcional: o que já muda na tela. Função pura, sem gravar
 *     back: (resposta, ...args) => valor,       // opcional: o que a ação devolve
 *   }
 *
 * Dentro de act(), a tela espera e mostra o erro dela. Fora, a mudança aparece na hora e, se a API recusar, é desfeita com aviso.
 */
import { api, LIVE } from "@/lib/api";
import { holdNotice, show } from "@/lib/notify";
import { enqueue, flush, getQueue, setDeliver } from "@/lib/outbox";
import { ACTIONS, MORE, READS, SCREENS } from "@/services/live/acoes";
import { accountNow, areaNow, ended, hold, parting, redraw, refresh, setMore, setQueued } from "@/services/live/base";
import { outdated, setScreens } from "@/services/live/espiar";
import { sampleOn } from "@/services/sample";

const fail = (code, message, status) => Object.assign(new Error(message), { code, ...(status && { status }) });
const noNet = () => fail("sem-rede", "Sem internet. Nada mudou. Tente de novo quando a conexão voltar.");
/** Nunca finge que deu certo: ação sem ligação é recusada. */
const missing = (name) => { console.error(`Ação sem ligação com a API: ${name}. Falta em services/live/acoes/.`); return fail("nao-ligado", "Esta parte ainda não está pronta.", 501); };

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
/** Faz o pedido, ou os pedidos, de uma ação. Cada passo tem chave própria e estável. */
async function perform(area, a, args, { id, at }) {
  let step = 0;
  const call = (method, path, body, opts = {}) => api(method, path, body, { area, ...opts, headers: { ...(method !== "GET" && { "Idempotency-Key": step++ ? `${id}-${step}` : id }), ...(at && { "X-Feito-Em": at }), ...opts.headers } });
  if (a.run) return a.run(call, ...args);
  const to = a.send(...args); // null: nada para mandar
  return to && call(...to);
}
/** Falhou sem resposta? A API pode ter feito. Repetir igual leva a mesma chave, e ela não faz duas vezes. */
const doubts = new Map();
export async function attempt(area, name, a, args) {
  const same = `${area} ${name} ${JSON.stringify(args)}`, id = doubts.get(same) ?? newId();
  try { const answer = await perform(area, a, args, { id }); doubts.delete(same); return answer; } catch (e) {
    if (!e.status || e.status >= 500) doubts.set(same, id); else doubts.delete(same);
    throw Object.assign(e, { id });
  }
}

/* act() abre a lista antes de chamar a ação e espera o que entrou nela, mesmo quando a tela não devolve a promessa. */
let open = null;
export async function collect(run) {
  const mine = [], before = open;
  let out;
  open = mine;
  try { out = run(); } finally { open = before; }
  const [first, ...rest] = await Promise.allSettled([out, ...mine]);
  const bad = [first, ...rest].find((r) => r.status === "rejected");
  if (bad) throw bad.reason;
  return first.value;
}
/** Põe um envio em andamento sob os cuidados de act() ou, fora dele, avisa a recusa. */
export function watch(promise, area) {
  holdNotice(promise.then(() => true, () => false)); // o aviso que a tela dá em seguida espera a resposta
  if (open) { open.push(promise); promise.catch(() => {}); return promise; }
  promise.catch((e) => { if (!e.code && !e.status) console.error(e); if (e.status === 401) ended(area); else show(e.message); });
  return promise;
}
const put = (area, name, args, id) => { enqueue(name, args, { id, area, conta: accountNow(area) }); redraw(area); };
async function go(area, name, a, args) {
  const h = hold(area, a.now && ((s) => a.now(s, ...args)));
  if (a.parts) parting(area, true); // antes do pedido: o aviso de saída pode chegar primeiro que a resposta
  try {
    if (getQueue().length) await flush(); // o que espera na fila vem antes: a saída não passa na frente da entrada
    const answer = await attempt(area, name, a, args);
    if (a.parts && !a.parts(answer)) parting(area, false);
    outdated(area);
    await h.settle(a.refresh !== false);
    return a.back ? a.back(answer, ...args) : answer;
  } catch (e) {
    if (a.parts) parting(area, false);
    // "Com internet" pode ser só o Wi-Fi sem sinal: o que vale sem internet vai para a fila, com a mesma chave.
    if (e.code === "sem-rede" && a.queued) { put(area, name, args, e.id); h.drop(); return undefined; }
    h.drop();
    if (e.status >= 400 && e.status < 500 && e.status !== 401) refresh(area); // a situação mudou: mostra como ficou
    throw e;
  }
}
export function link(name, demo) {
  if (!LIVE) return demo;
  const live = (...args) => {
    const a = ACTIONS[name], area = areaNow();
    if (sampleOn()) return watch(Promise.reject(fail("exemplo", "Esta é a conta de exemplo do guia. Nada mudou.", 422)), area);
    if (!a) return watch(Promise.reject(missing(name)), area);
    if (!navigator.onLine) {
      if (!demo.queued) return watch(Promise.reject(noNet()), area);
      put(area, name, args, newId());
      return watch(Promise.resolve(), area);
    }
    return watch(go(area, name, { ...a, queued: !!demo.queued }, args), area);
  };
  return Object.assign(live, demo.queued && { queued: true });
}
/** Leitura que a demonstração inventa na hora: export const reviews = linkRead("reviews", reviewsNow, () => []). Sem ligação, vale o vazio, nunca o exemplo; ele só aparece no guia (services/sample.js). */
export const linkRead = (name, demo, empty) => (LIVE ? (...args) => (sampleOn() ? demo(...args) : READS[name]?.(...args) ?? empty(...args)) : demo);

if (LIVE) {
  setMore(MORE); setScreens(SCREENS);
  // O que espera na fila já aparece na tela, também depois de recarregar.
  setQueued((area) => getQueue().filter((i) => i.area === area && ACTIONS[i.name]?.now).map((i) => ({ now: (s) => ACTIONS[i.name].now(s, ...i.args) })));
  setDeliver(async ({ id, name, args, at, area }) => {
    const a = ACTIONS[name];
    if (!a) throw Object.assign(missing(name), { status: 422 }); // recusada: presa na fila, seguraria as outras
    await perform(area, a, args, { id, at });
    outdated(area);
    hold(area, a.now && ((s) => a.now(s, ...args))).settle(a.refresh !== false); // sai da fila agora, e da tela só quando a leitura nova chegar
  }, (i) => !!i.conta && i.conta === accountNow(i.area));
}
