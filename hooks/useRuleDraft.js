"use client";
/**
 * As mudanças de regra que ainda não foram salvas. Trocar de tópico não perde nada: o rascunho fica até salvar, desfazer ou sair da página.
 *   const draft = useRuleDraft("taxas");   draft.value("COMPANY_FEE")   draft.set("COMPANY_FEE", 12)
 *   <SaveBar {...draft.bar} />   ou, com textos e listas no mesmo tópico, <SaveBar {...joinDrafts(regras, textos)} />
 * Quase sempre basta <Rule id="COMPANY_FEE" draft={draft} />, do Kit.
 */
import { useState } from "react";
import { sayPayTo } from "@/lib/admin/payTo";
import { sayRoles } from "@/lib/admin/roles";
import { PLACED } from "@/lib/admin/ruleTopics";
import { sayRule } from "@/lib/admin/units";
import { RULE, ruleWarnings, WITH_PASSWORD } from "@/lib/ruleList";
import { rulesError } from "@/lib/rulesError";
import { act } from "@/services/act";
import { jot } from "@/services/admin/store";
import { publishRules, useRules } from "@/services/rules";
import useSettings from "@/hooks/useSettings";

const drafts = {}; // { assunto: { regra: valor } }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NAMES = Object.fromEntries(PLACED.map((r) => [r.id, r.name]));
export const KEPT = "Fica no histórico, e dá para voltar atrás.";
/** O nome de uma regra na tela. */
export const ruleName = (id) => NAMES[id] || RULE[id].name;
/** O que mudou em uma regra, em palavras: quase sempre uma linha; função e dados para receber, uma por parte. */
export const sayChange = (id, from, to) => (id === "ROLES" ? sayRoles(from, to) : id === "PAY_TO" ? sayPayTo(from, to) : [{ id, name: ruleName(id), from: sayRule(RULE[id], from), to: sayRule(RULE[id], to) }]);
export default function useRuleDraft(topic) {
  const { version, values } = useRules(), [{ nome }] = useSettings(), [draft, keep] = useState(drafts[topic] || {});
  const put = (next) => { drafts[topic] = next; keep(next); };
  const undo = (id) => { if (typeof id !== "string") return put({}); const { [id]: gone, ...rest } = draft; put(rest); };
  /** Várias de uma vez. As que voltaram ao valor de agora saem do rascunho. */
  const setAll = (more) => put(Object.fromEntries(Object.entries({ ...draft, ...more }).filter(([id, v]) => !same(v, values[id]))));
  const ids = Object.keys(draft).filter((id) => !same(draft[id], values[id])), all = { ...values, ...draft }, changes = ids.flatMap((id) => sayChange(id, values[id], draft[id]));
  const wrong = ids.length ? rulesError(all, values) : null;
  const after = [...new Set(ids.map((id) => RULE[id].when)), ...(ids.length ? ruleWarnings(values, all) : []), KEPT], password = ids.some((id) => WITH_PASSWORD.includes(id));
  const save = async ({ text, senha }) => {
    await act("publishRules", publishRules, { base: version, values: Object.fromEntries(ids.map((id) => [id, draft[id]])), reason: text, password: senha, by: nome });
    jot("regras", "regras.publicar", changes.map((c) => ({ id: c.id, nome: c.name, detalhe: { de: c.from, para: c.to, motivo: text } }))); put({});
  };
  return {
    values: all, value: (id) => all[id], was: (id) => (ids.includes(id) ? (changes.find((c) => c.id === id)?.from ?? "como estava") : undefined), changes,
    set: (id, value) => (same(value, values[id]) ? undo(id) : put({ ...draft, [id]: value })), setAll, undo, saved: values, after, password, problem: wrong?.text, save,
    bar: { changes, after, password, problem: wrong?.text, onSave: save, onUndo: undo },
  };
}
/** Dois rascunhos em uma barra só. Salva um e depois o outro; se o segundo falhar, só ele continua na barra. */
export const joinDrafts = (...all) => {
  const on = all.filter((d) => d.changes.length);
  return { changes: on.flatMap((d) => d.changes), after: [...new Set(on.flatMap((d) => d.after.filter((t) => t !== KEPT))), KEPT], password: on.some((d) => d.password), problem: on.find((d) => d.problem)?.problem,
    onSave: async (x) => { for (const d of on) await d.save(x); }, onUndo: () => all.forEach((d) => d.undo()) };
};
