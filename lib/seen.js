/** Avisos já vistos, dos mais novos para os mais antigos, como na API, que guarda os mil últimos de cada pessoa. */
const KEEP = 1000;
export const addSeen = (seen = [], ids = []) => [...new Set([...ids, ...seen])].slice(0, KEEP);
/** [os novos, os já vistos], na ordem da lista. */
export const splitSeen = (list, seen = []) => { const s = new Set(seen); return [list.filter((n) => !s.has(n.id)), list.filter((n) => s.has(n.id))]; };
