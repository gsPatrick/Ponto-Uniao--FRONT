/** Valores de regra na língua de quem lê: "3 dias", "R$ 18,00", "10%", "segunda-feira". Nunca o nome técnico da unidade. */
import { brl } from "@/lib/themes";

const WORDS = { dia: ["dia", "dias"], dias: ["dia", "dias"], "dias úteis": ["dia útil", "dias úteis"], min: ["minuto", "minutos"], "missões": ["missão", "missões"], lugares: ["lugar", "lugares"], pessoas: ["pessoa", "pessoas"], letras: ["letra", "letras"], meses: ["mês", "meses"], anexos: ["anexo", "anexos"], pontos: ["ponto", "pontos"], estrelas: ["estrela", "estrelas"], "funções": ["função", "funções"], repasses: ["Pix", "Pix"], cursos: ["curso", "cursos"], "avaliações": ["avaliação", "avaliações"], km: ["km", "km"], letras: ["letra", "letras"] };
/** Regras em horas que são uma hora do dia, e não um tempo. */
const CLOCK = ["ADVANCE_UNTIL", "NIGHT_FROM", "NIGHT_TO"];
export const WEEK = [["Dom", "domingo"], ["Seg", "segunda-feira"], ["Ter", "terça-feira"], ["Qua", "quarta-feira"], ["Qui", "quinta-feira"], ["Sex", "sexta-feira"], ["Sáb", "sábado"]];
const num = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
/** 1.5 horas vira "1 hora e 30 minutos". */
function hours(n) { const h = Math.trunc(n), m = Math.round((n - h) * 60), a = `${num(h)}\u00a0${h === 1 ? "hora" : "horas"}`, b = `${m}\u00a0${m === 1 ? "minuto" : "minutos"}`; return !m ? a : h ? `${a} e ${b}` : b; }
export function unitText(value, unit = "") {
  if (typeof value === "boolean") return value ? "Ligado" : "Desligado";
  if (unit === "R$") return brl(value);
  if (unit === "%") return `${num(value)}%`;
  if (unit === "h") return hours(value);
  if (unit === "prazo") return value >= 24 && value % 24 === 0 ? unitText(value / 24, "dias") : hours(value);
  if (unit === "dia do mês") return `dia\u00a0${value}`;
  if (unit === "semana") return WEEK[value][1];
  const w = WORDS[unit]; return w ? `${num(value)}\u00a0${value === 1 ? w[0] : w[1]}` : [num(value), unit].filter(Boolean).join("\u00a0");
}
/** Quanto o menos e o mais andam. Dinheiro alto anda mais rápido; o valor exato entra tocando no número. */
export const stepOf = (value, unit, step = 1) => (unit === "R$" ? (value >= 10000 ? 1000 : value >= 1000 ? 100 : value >= 100 ? 10 : value >= 20 ? 1 : 0.5) : unit === "prazo" ? (value >= 24 ? 24 : 1) : step < 0.5 ? 0.5 : step);
export const clampTo = (n, { min = 0, max = Infinity, step = 0.01 }) => { const grid = Math.round(n / step) * step; return Number(Math.min(max, Math.max(min, grid)).toFixed(2)); };
/** O próximo valor de um toque: 1 para mais, -1 para menos. */
export function stepTo(value, side, unit, limits) {
  const s = stepOf(side < 0 ? value - 0.01 : value, unit, limits.step), n = side > 0 ? Math.floor(value / s + 1e-9) * s + s : Math.ceil(value / s - 1e-9) * s - s;
  return clampTo(n, { ...limits, step: unit === "R$" ? 0.01 : limits.step });
}
/** "1.234,5" vira 1234.5; texto que não é número vira null. */
export function readNumber(text) { const t = String(text).replace(/[R$%\s\u00a0]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; }
/** O valor de uma regra em palavras. rule: a linha de lib/ruleList.js. */
export function sayRule(rule, value) {
  if (rule.options) return rule.options.find(([id]) => id === value)?.[1] ?? "";
  if (CLOCK.includes(rule.id)) return `${value}h`;
  if (Array.isArray(value)) return value.filter((v) => !rule.keep?.includes(v)).map((v) => sayRule(rule, v)).join(", ") || "Nenhum";
  if (rule.off !== undefined && value === rule.off) return "Desligado";
  return unitText(rule.per ? Math.round(value * rule.per) : value, rule.group === "prazos" ? "prazo" : rule.unit);
}
