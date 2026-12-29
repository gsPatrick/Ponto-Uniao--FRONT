/** Onde a pessoa está ou esteve na missão, em palavras. posicoes: [{ momento, latitude, longitude, km, em }], da mais nova à mais antiga. */
import { conta } from "@/lib/regras-texto/escrever";

const km = (n) => (n == null ? "Local registrado" : `A ${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km da loja`);
const WHEN = { entrada: "no check-in", durante: "durante a missão", saida: "no check-out" };
function ago(at, now) {
  const min = Math.max(0, Math.floor((now - new Date(at)) / 60000));
  return min < 1 ? "agora" : min < 60 ? `há ${min} min` : `há ${conta(Math.floor(min / 60), "hora", "horas")}`;
}
/** { text, href, on } da última posição, ou null. Quem está trabalhando lê há quanto tempo, mesmo que tenha chegado antes da hora. */
export function whereText(p, now = Date.now()) {
  const x = p.posicoes?.[0], on = p.status === "trabalhando";
  if (!x) return null;
  return { on, text: `${km(x.km)}, ${on ? ago(x.em, now) : WHEN[x.momento]}`, href: `https://www.google.com/maps/search/?api=1&query=${x.latitude},${x.longitude}` };
}
