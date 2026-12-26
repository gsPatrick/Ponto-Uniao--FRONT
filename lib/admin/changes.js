/** O histórico de Sistema: regras e textos juntos, em frases, e o que é preciso para voltar cada mudança. Conta pura, sem tela. */
import { CONTENT } from "@/lib/admin/content";
import { sayPayTo } from "@/lib/admin/payTo";
import { sayRoles } from "@/lib/admin/roles";
import { PLACED } from "@/lib/admin/ruleTopics";
import { sayRule } from "@/lib/admin/units";
import { RULE } from "@/lib/ruleList";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), NAMES = Object.fromEntries(PLACED.map((r) => [r.id, r.name]));
const TOPIC = Object.fromEntries(PLACED.map((r) => [r.id, r.topic]));
/** Dinheiro que muda de caminho volta só no próprio tópico, com todos os passos. */
const BY_HAND = ["MONEY_MODE", "FEE_FROM", "GATEWAY_FEE_BY"];
const sayOne = (m) => (m.regra === "ROLES" ? sayRoles(m.antes ? [m.antes] : [], m.depois ? [m.depois] : []) : m.regra === "PAY_TO" ? sayPayTo({ [m.item]: m.antes }, { [m.item]: m.depois }) : [{ id: m.regra, name: NAMES[m.regra] || RULE[m.regra].name, from: sayRule(RULE[m.regra], m.antes), to: sayRule(RULE[m.regra], m.depois) }]);
/** Os valores para desfazer uma versão de regras, ou null se não dá: chave Pix escondida, ou já está como antes. */
export function undoRules(version, values) {
  const out = {};
  for (const m of version.mudou) {
    if (BY_HAND.includes(m.regra) || (m.regra === "PAY_TO" && m.item === "chave")) return null;
    if (m.regra === "PAY_TO") out.PAY_TO = { ...(out.PAY_TO ?? values.PAY_TO), [m.item]: m.antes ?? "" };
    // Função criada não some: volta desligada.
    else if (m.regra === "ROLES") out.ROLES = (out.ROLES ?? values.ROLES).map((r) => (r.id !== m.item ? r : m.antes ?? { ...r, inactive: true }));
    else out[m.regra] = m.antes;
  }
  return Object.entries(out).some(([k, v]) => !same(v, values[k])) ? out : null;
}
export const undoContent = (version, see) => { const out = Object.fromEntries(version.mudou.map((m) => [m.conteudo, m.antes])); return Object.entries(out).some(([k, v]) => !same(v, see(k))) ? out : null; };
/** [{ id, em, por, motivo, topics, items: [{ id, name, from, to }], rules?, content?, password }], da mais nova à mais antiga. */
export function timeline(allRules, allContents, values, see) {
  // Regra ou texto que este aplicativo ainda não conhece fica de fora, em vez de derrubar o Histórico.
  const known = (list, ok) => (list ?? []).map((v) => ({ ...v, mudou: (v.mudou ?? []).filter(ok) })).filter((v) => v.mudou.length);
  const rules = known(allRules, (m) => !!RULE[m.regra]), contents = known(allContents, (m) => !!CONTENT[m.conteudo]);
  return [
    ...rules.map((v) => { const undo = undoRules(v, values); return { id: `r${v.versao}`, em: v.em, por: v.por, motivo: v.motivo, items: v.mudou.flatMap(sayOne), topics: [...new Set(v.mudou.map((m) => TOPIC[m.regra]))], rules: undo, password: v.mudou.some((m) => ["PAY_TO", "TEAM_SESSION_HOURS"].includes(m.regra)) }; }),
    ...contents.map((v) => ({ id: `c${v.versao}`, em: v.em, por: v.por, motivo: v.motivo, items: v.mudou.flatMap((m) => m.itens), topics: [], content: undoContent(v, see), password: v.mudou.some((m) => CONTENT[m.conteudo]?.password) })),
  ].sort((a, b) => new Date(b.em) - new Date(a.em));
}
