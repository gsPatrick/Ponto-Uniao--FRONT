/**
 * Caminho único até a API. O endereço é o do próprio site (next.config repassa),
 * então o cookie da sessão nunca vai para outro domínio.
 * Sem NEXT_PUBLIC_API=sim, tudo segue em demonstração.
 */
export const LIVE = process.env.NEXT_PUBLIC_API === "sim";
const SLOW = 20000;
/** A API chama de equipe o que na tela é a área do admin. */
export const areaOnApi = (area) => (area === "admin" ? "equipe" : area);

export async function api(method, path, body, { area = "", keepalive = false } = {}) {
  let res;
  try {
    res = await fetch(`/api/v1${path}`, {
      method, keepalive, credentials: "same-origin", signal: AbortSignal.timeout(SLOW),
      headers: { ...(body && { "Content-Type": "application/json" }), ...(area && { "X-Area": areaOnApi(area) }) }, body: body && JSON.stringify(body),
    });
  } catch { throw Object.assign(new Error("Sem conexão. Confira a internet e tente de novo."), { code: "sem-rede" }); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || "Não deu certo. Tente de novo."), { code: data.error, campo: data.campo, pendencias: data.pendencias, status: res.status, wait: Number(res.headers.get("Retry-After")) * 1000 || undefined });
  return data;
}
