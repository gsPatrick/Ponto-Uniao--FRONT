"use client";
/**
 * As mudanças de texto, lista e contato que ainda não foram salvas. O mesmo formato de useRuleDraft, para as duas caberem em uma barra só.
 *   const draft = useContentDraft("listas");   draft.value("lista.motivos.falta")   draft.set("lista.motivos.falta", itens)
 */
import { useState } from "react";
import { CONTENT, contentProblem } from "@/lib/admin/content";
import { feesOf } from "@/lib/admin/textCheck";
import { act } from "@/services/act";
import { publishContent, useContent } from "@/services/admin/conteudos";
import { record } from "@/services/admin/store";
import { useRules } from "@/services/rules";
import { KEPT } from "@/hooks/useRuleDraft";
import useSettings from "@/hooks/useSettings";

const drafts = {}, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOW = "Vale na hora, para as pessoas, as empresas e o site.", NEXT = "O que já foi enviado ou aceito continua como estava.", ACCEPT = "Os termos sobem de versão, e as pessoas aceitam de novo ao entrar.";
export default function useContentDraft(topic) {
  const { version, value } = useContent(), { values: rules } = useRules(), [{ nome }] = useSettings(), [draft, keep] = useState(drafts[topic] || {});
  const put = (next) => { drafts[topic] = next; keep(next); };
  const undo = (id) => { if (typeof id !== "string") return put({}); const { [id]: gone, ...rest } = draft; put(rest); };
  const ids = Object.keys(draft).filter((id) => !same(draft[id], value(id))), changes = ids.flatMap((id) => CONTENT[id].say(value(id), draft[id])), extra = { fees: feesOf(rules) };
  const owner = ids.includes("empresa") && ["razao", "cnpj"].some((k) => draft.empresa[k] !== value("empresa")[k]) && rules.OWNER_NEEDS_ACCEPT;
  const after = [NOW, NEXT, ...(owner || ids.some((id) => CONTENT[id].accept) ? [ACCEPT] : []), KEPT], password = ids.some((id) => CONTENT[id].password), problem = ids.map((id) => contentProblem(id, draft[id], extra)).find(Boolean) || "";
  const save = async ({ text, senha }) => {
    await act("publishContent", publishContent, { base: version, values: Object.fromEntries(ids.map((id) => [id, draft[id]])), reason: text, password: senha, by: nome });
    record("conteudos", "conteudos.publicar", changes.map((c) => ({ id: c.id, nome: c.name, detalhe: { de: c.from, para: c.to, motivo: text } }))); put({});
  };
  return { value: (id) => draft[id] ?? value(id), saved: value, touched: (id) => ids.includes(id), set: (id, v) => (same(v, value(id)) ? undo(id) : put({ ...draft, [id]: v })), undo, extra, changes, after, password, problem, save, bar: { changes, after, password, problem, onSave: save, onUndo: undo } };
}
