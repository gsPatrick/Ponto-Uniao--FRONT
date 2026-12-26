/** Conta a tela aberta, só com a API e só de quem ligou "Ajudar a melhorar o aplicativo". Vai a tela e o tipo de aparelho, nunca quem é. Falhar não aparece. */
import { api, LIVE } from "@/lib/api";

/** "/autonomo/ganhos?aba=extrato" → "ganhos"; "/empresa" → "inicio". */
export const screenOf = (path) => path.split(/[?#]/)[0].split("/")[2] || "inicio";
export const deviceOf = (width, touch) => (!touch ? "computador" : width < 700 ? "celular" : "tablet");
export function countScreen(area, path, on) {
  if (!LIVE || !on || area === "admin") return;
  const has = (q) => matchMedia(q).matches;
  const body = { tela: screenOf(path), aparelho: deviceOf(Math.min(screen.width, screen.height), has("(pointer: coarse)")), instalado: has("(display-mode: standalone)") || navigator.standalone === true };
  api("POST", "/app/uso", body, { area, keepalive: true }).catch(() => {});
}
