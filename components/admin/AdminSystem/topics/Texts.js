"use client";
/** Termos e dúvidas: o que as pessoas leem e aceitam. Texto de página do site não muda por aqui. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Card, Phrase, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { CONTENT, FAQ, FAQ_KEYS, LEGAL, phrases, setPhrase } from "@/lib/admin/content";
import { keysIn } from "@/lib/admin/textCheck";
import { frases } from "@/lib/regras-texto/frases";
import { useConfig } from "@/services/config";
import { useRules } from "@/services/rules";
import ItemsSheet, { OpenRows, sayOn } from "./ItemsSheet";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const left = (doc) => phrases(doc).reduce((n, [, , t]) => n + (t.match(/\[\[/g)?.length ?? 0), 0);
export default function Texts() {
  const rules = useRuleDraft("textos"), draft = useContentDraft("textos"), { values } = useRules(), config = useConfig(), live = frases(values, config), [open, setOpen] = useState(null);
  const doc = open?.startsWith("legal.") && draft.value(open), rows = doc ? phrases(doc) : [], faq = open?.startsWith("duvidas.") && open.slice(8);
  const limits = (t) => ({ max: 3000, keys: [...new Set(keysIn(t))], ...draft.extra });
  return (
    <div className={kit.topic}>
      <Card title="O que as pessoas aceitam" text="Mudou uma frase? O texto sobe de versão, e todo mundo aceita de novo ao entrar. Mostre ao advogado antes de salvar.">
        <OpenRows label="Textos legais" onOpen={setOpen} rows={LEGAL.map(([id, name]) => { const n = left(draft.value(`legal.${id}`)); return { id: `legal.${id}`, name, text: n ? `${n} ${n === 1 ? "parte falta" : "partes faltam"} definir` : "Completo", edited: draft.touched(`legal.${id}`) }; })} />
      </Card>
      <Card title="Dúvidas frequentes" text="Aparecem no site e na ajuda. Quando uma regra muda, a resposta muda junto."><OpenRows label="Dúvidas" onOpen={setOpen} rows={FAQ.map(([k, name]) => ({ id: `duvidas.${k}`, name, text: `${draft.value(`duvidas.${k}`).filter((x) => x.on).length} ligadas`, edited: draft.touched(`duvidas.${k}`) }))} /></Card>
      <RuleCards topic="textos" draft={rules} />
      <SaveBar {...joinDrafts(rules, draft)} />
      {doc && <Sheet title={CONTENT[open].name} onClose={() => setOpen(null)}>{(close) => (
        <>
          <p className={styles.say}>Toque em uma frase para mudar. As partes coloridas o sistema preenche; onde está escrito “Falta preencher”, ainda falta a informação.</p>
          {rows.map(([path, where, text], i) => <div key={path} className={styles.legal}>{rows[i - 1]?.[1] !== where && <h3>{where}</h3>}<Phrase label={`${where}, frase ${i + 1}`} value={text} rules={limits(phrases(draft.saved(open)).find(([p]) => p === path)[2])} live={live} onChange={(v) => draft.set(open, setPhrase(doc, path, v))} /></div>)}
          {draft.touched(open) && <button type="button" className={styles.link} onClick={() => draft.undo(open)}>Voltar ao que era antes</button>}
          <Button full onClick={close}>Pronto</Button>
        </>
      )}</Sheet>}
      {faq && <ItemsSheet title={CONTENT[open].name} about="Toque em uma para mudar a pergunta ou a resposta." phrase live={live} add="Pôr mais uma dúvida" blank={{ text: "" }} items={draft.value(open)} nameRules={{ max: 160, keys: FAQ_KEYS[faq], ...draft.extra }} fields={[["text", "Resposta", { max: 600, keys: FAQ_KEYS[faq], ...draft.extra }]]} onChange={(v) => draft.set(open, v)} onClose={() => setOpen(null)} />}
    </div>
  );
}
