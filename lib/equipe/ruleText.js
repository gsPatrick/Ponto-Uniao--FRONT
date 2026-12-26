/** O valor de uma regra em palavras, e do campo da tela para o valor guardado. */
import { toMoney } from "@/lib/equipe/say";
import { brl } from "@/lib/themes";
import { RULE } from "@/lib/ruleList";

const br = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const ONE = { dias: "dia", "dias úteis": "dia útil", missões: "missão", lugares: "lugar", meses: "mês", pontos: "ponto", estrelas: "estrela" };
/** O nome do campo. */
const LABEL = { h: "Horas", min: "Minutos", "%": "Porcentagem", "R$": "Reais", "dia do mês": "Dia do mês" };
export const fieldName = (rule) => LABEL[rule.unit] || (rule.unit ? rule.unit[0].toUpperCase() + rule.unit.slice(1) : "Valor");
const unit = (n, u) => (Math.abs(n) === 1 ? ONE[u] || u : u);
/** 0.25 h guardado aparece como 15 min. */
const seen = (rule, v) => (rule.per ? Math.round(v * rule.per * 100) / 100 : v);
export function ruleText(id, value, item) {
  if (id === "PAY_TO") return value || "Em branco";
  if (id === "ROLES") return !value ? "Não existia" : `${value.name}, ${brl(value.rate)} por hora${value.inactive ? ", desligada" : ""}`;
  const rule = RULE[id];
  if (!rule) return String(value);
  if (rule.options) return rule.options.find(([v]) => v === value)?.[1] ?? String(value);
  if (rule.list) { const l = value.map((n) => br(seen(rule, n))); const t = l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l.at(-1)}` : l[0]; return rule.unit === "%" ? `${t}%` : `${t} ${rule.unit}`; }
  const n = seen(rule, value);
  if (rule.off === n) return "Desligado";
  if (rule.unit === "R$") return brl(n);
  return rule.unit === "%" ? `${br(n)}%` : `${br(n)} ${unit(n, rule.unit)}`;
}
const PAY_FIELD = { chave: "chave Pix", titular: "titular", banco: "banco", instrucao: "instrução" };
export const ruleName = (id, item, change) => (id === "ROLES" ? (change?.depois || change?.antes)?.name || item : id === "PAY_TO" ? `Dados para receber: ${PAY_FIELD[item] || item}` : RULE[id]?.name || id);
/** Para o campo de texto. Lista sai separada por ponto e vírgula: "200; 1.000". */
export const toField = (rule, value) => (rule.list ? value.map((n) => br(seen(rule, n))).join("; ") : rule.unit === "R$" ? br(value) : typeof value === "number" ? String(seen(rule, value)).replace(".", ",") : String(value));
/** Do campo para o valor. Texto que não é número vira NaN, e quem confere acusa. */
export function fromField(rule, text) {
  if (rule.options) return rule.options.find(([v]) => String(v) === text)?.[0];
  const one = (t) => { if (rule.unit === "R$") return toMoney(t) ?? NaN; const clean = t.trim().replace(",", "."); const n = clean === "" ? NaN : Number(clean); return rule.per ? n / rule.per : n; };
  return rule.list ? text.replace(/R\$\s*/g, "").split(/[;\s]+/).filter(Boolean).map(one) : one(text);
}
