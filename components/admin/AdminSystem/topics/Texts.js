"use client";
/** Termos e dúvidas: o que as pessoas leem e aceitam. Texto de página do site não muda por aqui. */
import { useState } from "react";
import { Card, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { CONTENT, FAQ, FAQ_KEYS, LEGAL, phrases } from "@/lib/admin/content";
import { frases } from "@/lib/regras-texto/frases";
import { useConfig } from "@/services/config";
import { useRules } from "@/services/rules";
import ItemsSheet, { OpenRows, sayOn } from "./ItemsSheet";
import LegalSheet from "./LegalSheet";
import RuleCards from "./RuleCards";

const left = (doc) => phrases(doc).reduce((n, [, , t]) => n + (t.match(/\[\[/g)?.length ?? 0), 0);
export default function Texts() {
  const rules = useRuleDraft("textos"), draft = useContentDraft("textos"), { values } = useRules(), config = useConfig(), live = frases(values, config), [open, setOpen] = useState(null);
  const doc = open?.startsWith("legal.") && draft.value(open), faq = open?.startsWith("duvidas.") && open.slice(8);
  const state = draft.value("legal.situacao"), firm = draft.value("empresa"), lgpd = draft.value("privacidade"), empty = LEGAL.reduce((n, [id]) => n + left(draft.value(`legal.${id}`)), 0);
  const waits = empty ? "Primeiro preencha as partes que faltam nos textos." : [firm.razao, firm.cnpj, firm.endereco, lgpd.encarregado, lgpd.email].every(Boolean) ? "" : "Primeiro preencha em Contatos a razão social, o CNPJ, o endereço e o encarregado dos dados.";
  return (
    <div className={kit.topic}>
      <Card title="O que as pessoas aceitam" text="Toque em um para mudar o texto, os tópicos e a ordem deles. Ao salvar, o texto sobe de versão, e todo mundo aceita de novo ao entrar. Mostre ao advogado antes de salvar.">
        <OpenRows label="Textos legais" onOpen={setOpen} rows={LEGAL.map(([id, name]) => { const n = left(draft.value(`legal.${id}`)); return { id: `legal.${id}`, name: draft.value(`legal.${id}`).title || name, text: n ? `${n} ${n === 1 ? "parte falta" : "partes faltam"} definir` : "Completo", edited: draft.touched(`legal.${id}`) }; })} />
        <Setting name="Um advogado aprovou os textos" text={state.minuta ? "Enquanto estiver desligado, as páginas avisam que o texto é uma minuta." : "O aviso de minuta saiu das páginas."} note={state.minuta ? waits : ""}>{state.minuta && waits ? <strong>Ainda não</strong> : <Toggle label="Um advogado aprovou os textos" value={!state.minuta} onChange={(on) => draft.set("legal.situacao", { minuta: !on })} />}</Setting>
      </Card>
      <Card title="Dúvidas frequentes" text="Aparecem no site e na ajuda. Quando uma regra muda, a resposta muda junto."><OpenRows label="Dúvidas" onOpen={setOpen} rows={FAQ.map(([k, name]) => ({ id: `duvidas.${k}`, name, text: `${draft.value(`duvidas.${k}`).filter((x) => x.on).length} ligadas`, edited: draft.touched(`duvidas.${k}`) }))} /></Card>
      <RuleCards topic="textos" draft={rules} />
      <SaveBar {...joinDrafts(rules, draft)} />
      {doc && <LegalSheet name={doc.title || CONTENT[open].name} doc={doc} saved={draft.saved(open)} edited={draft.touched(open)} live={live} extra={draft.extra} onChange={(v) => draft.set(open, v)} onUndo={() => draft.undo(open)} onClose={() => setOpen(null)} />}
      {faq && <ItemsSheet title={CONTENT[open].name} about="Toque em uma para mudar a pergunta ou a resposta." phrase live={live} add="Pôr mais uma dúvida" blank={{ text: "" }} items={draft.value(open)} nameRules={{ max: 160, keys: FAQ_KEYS[faq], ...draft.extra }} fields={[["text", "Resposta", { max: 600, keys: FAQ_KEYS[faq], ...draft.extra }]]} onChange={(v) => draft.set(open, v)} onClose={() => setOpen(null)} />}
    </div>
  );
}
