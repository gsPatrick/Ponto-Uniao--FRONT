/** Regras de texto e de tempo da Comunidade, usadas pela tela e pelo serviço. O texto é conferido como na API. */
import { shortDate } from "@/lib/missions";

// Sem "lookbehind": iPhone antigo não abre a página inteira se achar um.
const CONTACT = [
  [/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, "o e-mail"], [/\d{3}\.\d{3}\.\d{3}-\d{2}|(^|\D)\d{11}(?!\d)/, "o documento ou o telefone"],
  [/(^|\D)(?:\+?55\s?)?\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}(?!\d)|(^|\D)9\d{4}[\s.-]?\d{4}(?!\d)/, "o telefone"], [/https?:\/\/|www\.|[\w-]+\.(?:com|net|org|br|me|ly|link|app)(?![\p{L}\d])/iu, "o endereço de site"],
];
const CODE = /<\/?[a-z!][^>]*>/i;
/** "" quando o texto serve; senão, a frase que diz o que mudar. */
export function wrongText(text, max, min = 1) {
  const t = text.trim();
  if (t.length < min) return min === 1 ? "Escreva alguma coisa." : `Escreva pelo menos ${min} letras.`;
  if (t.length > max) return `Use até ${max} letras.`;
  if (CODE.test(t)) return "Use só texto, sem código.";
  const found = CONTACT.find(([r]) => r.test(t));
  return found ? `Tire ${found[1]}. Assim você protege os seus dados e os dos outros.` : "";
}
export const pointsText = (n) => (n === 1 ? "1 ponto" : `${n.toLocaleString("pt-BR")} pontos`);
const MIN = 60000;
export function ago(iso, now = Date.now()) {
  const m = Math.floor((now - Date.parse(iso)) / MIN);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  if (m < 1440) return `há ${Math.floor(m / 60)} h`;
  if (m < 2880) return "ontem";
  const d = new Date(iso);
  return shortDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
}
