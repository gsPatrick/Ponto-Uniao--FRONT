/**
 * A conta de exemplo do guia (components/app/Guide). Ligada, as telas leem os dados de exemplo, e nada é lido da conta da pessoa, gravado ou mandado para a API.
 * Fica só na memória: recarregar a página já devolve a conta de verdade. As regras e os textos continuam os de agora.
 */
let on = false;
const subs = new Set();
export const sampleOn = () => on;
export const onSample = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export function setSample(next) { if (on === next) return; on = next; subs.forEach((fn) => fn()); }
/** Ouve a fonte de sempre e também a troca para o exemplo. */
export const withSample = (subscribe) => (fn) => { const a = subscribe(fn), b = onSample(fn); return () => { a(); b(); }; };
/** Um guardador de configurações que mostra o exemplo durante o guia. mix(exemplo, de verdade): o que da pessoa continua valendo. Só `guia` é gravado. */
export function sampled(store, sample, mix) {
  let seen, value;
  const get = () => { const real = store.get(); if (!on) return real; if (seen !== real) { seen = real; value = mix(sample, real); } return value; };
  const save = (patch) => (on && !("guia" in patch) ? true : store.save(patch));
  return { ...store, get, save, set: (id, v) => save({ [id]: v }), subscribe: withSample(store.subscribe) };
}
