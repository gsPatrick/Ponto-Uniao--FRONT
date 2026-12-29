/**
 * Onde a pessoa está, lido do aparelho. Só durante a missão e só com o aplicativo aberto.
 * O aparelho pergunta uma vez, no check-in. Depois, a tela lê sem perguntar; se ele parar de deixar, a pessoa liga de novo com um toque.
 */
let state = "off"; // "on": o aparelho deixou; "off": ainda não; "denied": a pessoa bloqueou
const subs = new Set();
const set = (v) => { if (v !== state) { state = v; subs.forEach((f) => f()); } };
export const whereState = () => state;
export const onWhere = (fn) => { subs.add(fn); return () => subs.delete(fn); };

/** { latitude, longitude, precisao } ou null. Nunca lança: sem posição, a missão segue. */
export const whereNow = (wait = 10000) => new Promise((ok) => {
  if (typeof navigator === "undefined" || !navigator.geolocation) return ok(null);
  navigator.geolocation.getCurrentPosition(
    ({ coords: c }) => { set("on"); ok({ latitude: c.latitude, longitude: c.longitude, precisao: Math.min(1e6, Math.round(c.accuracy || 0)) }); },
    (e) => { set(e.code === 1 ? "denied" : state); ok(null); },
    { timeout: wait, maximumAge: 30000, enableHighAccuracy: true });
});
/** O aparelho já deixou? Descobre sem perguntar nada à pessoa. */
export async function checkWhere() {
  try { const p = await navigator.permissions.query({ name: "geolocation" }); if (p.state !== "prompt") set(p.state === "granted" ? "on" : "denied"); } catch {}
  return state;
}
/** Espera a leitura que já começou, mas não segura o check-in por causa dela. */
export const within = (reading, ms) => Promise.race([reading, new Promise((ok) => { setTimeout(() => ok(null), ms); })]);
