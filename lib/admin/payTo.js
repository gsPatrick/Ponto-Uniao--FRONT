/** Os dados para receber as recargas. A chave Pix nunca aparece inteira no histórico. */
export const PAY_FIELDS = [["chave", "Chave Pix"], ["titular", "Nome de quem recebe"], ["banco", "Banco"], ["instrucao", "Recado para a empresa"]];
export const hideKey = (v) => (!v ? "Vazio" : v.includes("•") ? v : v.includes("@") ? v.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `•••${v.slice(-4)}`);
const say = (k, v) => (k === "chave" ? hideKey(v) : v || "Vazio");
export const sayPayTo = (a, b) => PAY_FIELDS.filter(([k]) => (a[k] || "") !== (b[k] || "")).map(([k, name]) => ({ id: `PAY_TO.${k}`, name, from: say(k, a[k]), to: say(k, b[k]) }));
