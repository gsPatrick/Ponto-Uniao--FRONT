"use client";
/** Cadastro e documentos: o que cada cadastro pede, por que um documento é recusado, e os prazos. */
import { useState } from "react";
import { Card, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import ItemsSheet, { OpenRows, sayOn } from "./ItemsSheet";
import RuleCards from "./RuleCards";

const DOCS = [["autonomo", "Quem trabalha"], ["empresa", "Empresas"]], WHY = [["envio", "Erro no envio", "O arquivo de antes volta a valer, se estava aprovado."], ["fraude", "Precisa de verificação", "A conta entra em verificação. A pessoa lê só a mensagem, nunca o motivo."]];
export default function Documents() {
  const rules = useRuleDraft("documentos"), draft = useContentDraft("documentos"), [open, setOpen] = useState(null), [kind, id] = open?.split(":") ?? [], all = draft.value("recusas"), why = WHY.find(([g]) => g === id);
  return (
    <div className={kit.topic}>
      <Card title="O que pedimos" text="Os documentos de cada cadastro, na ordem em que aparecem."><OpenRows label="Documentos" rows={DOCS.map(([a, name]) => ({ id: `doc:${a}`, name, text: sayOn(draft.value(`documentos.${a}`)), edited: draft.touched(`documentos.${a}`) }))} onOpen={setOpen} /></Card>
      <Card title="Motivos para recusar um documento" text="Os botões que você usa ao recusar, e o que a pessoa lê."><OpenRows label="Motivos de recusa" rows={WHY.map(([g, name]) => ({ id: `why:${g}`, name, text: sayOn(all.filter((r) => r.grupo === g)) }))} onOpen={setOpen} /></Card>
      <RuleCards topic="documentos" draft={rules} />
      <SaveBar {...joinDrafts(rules, draft)} />
      {kind === "doc" && <ItemsSheet title={`Documentos: ${DOCS.find(([a]) => a === id)[1].toLowerCase()}`} about="Toque em um para mudar o nome e a ajuda." need add="Pedir outro documento" blank={{ hint: "", text: "", need: false }} items={draft.value(`documentos.${id}`)} nameRules={draft.extra}
        fields={[["hint", "Ajuda curta, embaixo do nome", { max: 120, empty: true, neutral: true, ...draft.extra }], ["text", "Explicação ao enviar", { max: 400, empty: true, neutral: true, ...draft.extra }]]} onChange={(v) => draft.set(`documentos.${id}`, v)} onClose={() => setOpen(null)} />}
      {kind === "why" && <ItemsSheet title={why[1]} about={why[2]} blank={{ grupo: id, text: "" }} items={all.filter((r) => r.grupo === id)} nameRules={{ neutral: false }} fields={[["text", "O que a pessoa lê", { max: 300, neutral: true }]]}
        onChange={(v) => draft.set("recusas", WHY.flatMap(([g]) => (g === id ? v : all.filter((r) => r.grupo === g))))} onClose={() => setOpen(null)} />}
    </div>
  );
}
