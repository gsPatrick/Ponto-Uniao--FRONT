/**
 * Caminho único até a API. O endereço é o do próprio site (next.config repassa),
 * então o cookie da sessão nunca vai para outro domínio.
 * Site publicado fala sempre com a API: esquecer uma variável não pode mostrar dados de exemplo a ninguém.
 * A demonstração existe só no computador de quem desenvolve, sem NEXT_PUBLIC_API=sim.
 */
export const LIVE = process.env.NEXT_PUBLIC_API === "sim" || (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_API !== "demonstracao");
const SLOW = 20000, HEAVY = 120000; // arquivo grande em rede ruim leva mais
/** A API chama de equipe o que na tela é a área do admin. */
export const areaOnApi = (area) => (area === "admin" ? "equipe" : area);

const FAILED = "Não deu certo. Tente de novo.";
/** Foto, logo e anexo vêm com o endereço da API ("/v1/fotos/..."). No site, ela mora em /api. */
const onSite = (k, v) => (typeof v === "string" && /^\/v1\/\S+$/.test(v) ? `/api${v}` : v);
const phrase = (v) => (typeof v === "string" && v.trim() ? v : "");
/**
 * body: objeto, ou o Blob de um arquivo. Devolve o corpo da resposta, null no 204. Lança { message, code, status, campo, pendencias, wait } e o que mais a API contar em `extra`.
 * Sem rede, demora demais ou conexão cortada no meio: code "sem-rede", sem status. Página no lugar da resposta (Wi-Fi que pede login): "resposta-invalida".
 */
export async function api(method, path, body, { area = "", keepalive = false, headers } = {}) {
  let res, text;
  const raw = typeof Blob !== "undefined" && body instanceof Blob; // arquivo vai como está
  try {
    res = await fetch(`/api/v1${path}`, {
      method, keepalive, credentials: "same-origin", signal: AbortSignal.timeout(raw ? HEAVY : SLOW),
      headers: { ...(body && { "Content-Type": raw ? body.type || "application/octet-stream" : "application/json" }), ...(area && { "X-Area": areaOnApi(area) }), ...headers }, body: raw ? body : body && JSON.stringify(body),
    });
    if (res.status === 204) return null;
    text = await res.text(); // cortada no meio não pode parecer resposta vazia
  } catch { throw Object.assign(new Error("Sem conexão. Confira a internet e tente de novo."), { code: "sem-rede" }); }
  let data = {}, broken = false;
  if (text.trim()) try { data = JSON.parse(text, onSite) ?? {}; } catch { broken = true; }
  if (res.ok && !broken) return data;
  if (res.ok) throw Object.assign(new Error(FAILED), { code: "resposta-invalida" });
  const { error, message, campo, pendencias, ...extra } = data;
  throw Object.assign(new Error(phrase(message) || FAILED), { code: phrase(error) || undefined, campo, pendencias, status: res.status, wait: Number(res.headers.get("Retry-After")) * 1000 || undefined, extra });
}
