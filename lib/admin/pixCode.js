/** O código que o banco dá a cada Pix: E, 8 números do banco, a data e a hora (UTC) e mais 11. É único: por ele, o mesmo Pix não entra duas vezes. */
const CODE = /E\d{8}(20\d{2})(\d{2})(\d{2})(\d{2})(\d{2})[A-Z0-9]{11}/;
/** Do que a pessoa colou. Se veio o comprovante inteiro, acha o código no meio. */
export const cleanCode = (text) => { const t = String(text ?? "").toUpperCase(), one = t.match(new RegExp(`(?<![A-Z0-9])${CODE.source}(?![A-Z0-9])`)); return one ? one[0] : t.replace(/\s/g, ""); };
/** Quando o Pix foi feito; null se não é um código. */
export function codeTime(code) {
  const m = code.match(new RegExp(`^${CODE.source}$`)); if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number), t = new Date(Date.UTC(y, mo - 1, d, h, mi));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d && h < 24 && mi < 60 && t <= Date.now() + 3600000 ? t : null;
}
