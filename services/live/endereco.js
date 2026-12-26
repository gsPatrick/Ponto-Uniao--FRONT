/** Endereços e páginas do que a API manda. lib/api.js já troca "/v1/..." por "/api/v1/..."; aqui só o vazio vira "". */
export const src = (path) => (typeof path === "string" ? path : "");
/** Várias páginas de uma lista, uma chamando a outra. R: resource(cursor => endereço). `most` é o limite de páginas; a primeira basta para abrir a tela. */
export function pagesOf(R, most) {
  const all = [];
  for (let n = 0, at = ""; n < most; n++) {
    const page = R.now(at);
    all.push(...(Array.isArray(page?.itens) ? page.itens.filter(Boolean) : []));
    if (!page?.proximo) break;
    at = page.proximo;
  }
  return all;
}
/** Para `screens`: a tela espera a primeira página. */
export const firstPage = (R) => () => ({ state: () => R.state("") });
export const next = (at) => (at ? `&cursor=${encodeURIComponent(at)}` : "");
