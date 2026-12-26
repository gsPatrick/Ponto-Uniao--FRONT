/** Avisos neste aparelho, com a API. Ela guarda quem recebe e manda os avisos, mesmo com o aplicativo fechado. */
import { api } from "@/lib/api";

const known = new Map(); // área -> endereço já registrado nesta página: a tela confere ao abrir e a cada volta
export const pushKey = async () => (await api("GET", "/avisos/chave")).chave;
export async function register(area, sub, again = false) {
  if (!again && known.get(area) === sub.endpoint) return;
  await api("POST", "/avisos/aparelhos", sub.toJSON(), { area });
  known.set(area, sub.endpoint);
}
/** Quem saiu da conta já não recebe: a API só manda para acesso aberto. Por isso, falhar aqui não é problema. */
export function unregister(area, sub) {
  known.delete(area);
  api("DELETE", "/avisos/aparelhos", { endpoint: sub.endpoint }, { area, keepalive: true }).catch(() => {});
}
export const testDevice = (area, sub, kind) => api("POST", "/avisos/teste", { kind, endpoint: sub.endpoint }, { area });
