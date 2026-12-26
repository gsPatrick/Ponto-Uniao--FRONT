/** O endereço da pessoa: `enderecoPartes` é o que se edita, e `endereco`, a linha que as telas mostram. A API monta a mesma linha. */
export const PARTS = ["rua", "numero", "complemento", "bairro", "cidade", "uf"];
export const lineOf = (d) => PARTS.map((k) => d[k]).filter(Boolean).join(", ");

const NUMBER = /^(\d[\w\s/-]{0,11}|s\/?n)$/i;
/** Conta de antes dos campos separados tem só a linha: aproveita "rua, número, bairro". O que não der para saber fica vazio, e o CEP completa. */
export function partsOf({ enderecoPartes, endereco }) {
  const blank = Object.fromEntries(PARTS.map((k) => [k, enderecoPartes?.[k] ?? ""]));
  if (blank.rua || !endereco) return blank;
  const [rua, numero, bairro, ...rest] = endereco.split(",").map((t) => t.trim());
  if (rest.length || !NUMBER.test(numero || "")) return { ...blank, rua: rest.length || numero ? "" : rua };
  return { ...blank, rua, numero, bairro: bairro || "" };
}
