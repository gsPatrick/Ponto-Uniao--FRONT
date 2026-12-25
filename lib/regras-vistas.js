/**
 * Quando as regras deste aparelho foram lidas com internet. Sem conexão, a tela de Regras diz esse dia e avisa que podem ter mudado.
 * Com a API, chame sawRules() quando a resposta das regras chegar.
 */
const KEY = "ponto.regras.vistas";
export function sawRules() { try { if (navigator.onLine) localStorage.setItem(KEY, new Date().toISOString()); } catch {} }
export const rulesSeen = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
/** A frase para quem está sem internet. */
export function keptText(at) {
  const d = new Date(at);
  if (!at || Number.isNaN(d.getTime())) return "Estas são as regras guardadas neste aparelho. Elas podem ter mudado.";
  const day = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }), hour = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `Estas são as regras guardadas em ${day}, às ${hour}. Elas podem ter mudado depois disso.`;
}
