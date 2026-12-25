/** Versão do aplicativo. A mesma de package.json: suba as duas juntas. */
export const VERSION = "0.1.0";
const parts = (v) => String(v).split(".").map((n) => Number(n) || 0);
/** min é a versão mais antiga que o servidor ainda atende; vazio não pede nada. */
export function isOld(min, now = VERSION) {
  if (!min) return false;
  const [a, b] = [parts(now), parts(min)];
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  return false;
}
