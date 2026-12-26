/** Busca sem acento; todas as palavras precisam aparecer. */
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const has = (text, query) => { const t = plain(text); return plain(query).split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };
