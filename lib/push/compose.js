/**
 * O aviso pronto para o aparelho, com o texto verdadeiro de cada um (lib/admin/textos/avisos.js, igual ao da API).
 * Só no servidor. O texto nunca vem de quem chama: o que o admin trocou na demonstração fica no aparelho dele, e só sai aqui quando a API enviar.
 * A tela bloqueada fica à vista de todos: nunca pôr valor em dinheiro, documento ou código de entrada.
 */
import AVISOS from "../admin/textos/avisos.js";
import MESSAGES from "./messages.js";

const DAY = { role: "Operador de caixa", when: "amanhã, 14h às 18h", place: "Mercado Modelo", unit: "Centro", name: "Caio", left: "3 horas", until: "28/12, às 14h", month: "Dezembro" };
/** Os dados da missão com os nomes que os textos usam. */
const keysOf = (d) => ({ missao: [d.role, d.when].filter(Boolean).join(", "), funcao: d.role, loja: d.place, unidade: d.unit, pessoa: d.name, falta: d.left, ate: d.until, mes: d.month });
const fill = (text, d) => text.replace(/\{([a-z_]+)\}/g, (_, k) => d[k] ?? "").replace(/ {2,}/g, " ").trim();
/** { title, body, action } de um tipo, ou null se o texto vem do sino. */
export function say(area, kind, data = DAY) {
  const a = AVISOS[MESSAGES[area][kind].aviso]; if (!a) return null;
  const d = keysOf(data), { titulo, texto, botao } = a.textos;
  return { title: fill(titulo, d), body: fill(texto, d), action: botao };
}
/**
 * Mensagem no formato que o iPhone novo entende sem ajuda (Declarative Web Push)
 * e que nos outros aparelhos é lida por pwa/worker.js.
 */
export function compose(area, kind, { origin, badge, data = DAY, mission = "", test = false }) {
  const { urgent, path = "" } = MESSAGES[area][kind];
  const { title, body, action } = say(area, kind, data);
  return {
    web_push: 8030,
    notification: { title, body: test ? `${body} (Teste)` : body, lang: "pt-BR", dir: "ltr", tag: `${area}-${kind}${mission && `-${mission}`}`, navigate: `${origin}/${area}${path}${mission && path === "/missoes" ? `?missao=${encodeURIComponent(mission)}` : ""}`, silent: false, ...(badge > 0 && { app_badge: String(badge) }) },
    ponto: { action, urgent: !!urgent },
  };
}
