"use client";
/** Dicas da equipe, em Comunidade: escolher o assunto, escrever e tirar. As que as pessoas mandam ficam em /admin/dicas. */
import { useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Card, Choice, Phrase, Setting } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { newId, TIP_LIMITS } from "@/lib/admin/content";
import { textProblem } from "@/lib/admin/textCheck";
import { ASSUNTOS_DA_DICA } from "@/lib/config/apoio";
import { OpenRows } from "./ItemsSheet";
import styles from "./System.module.css";

const NEW = "+", ABOUT = ASSUNTOS_DA_DICA.slice(1), aboutName = (id) => ABOUT.find(([a]) => a === id)?.[1] ?? "";
function TipSheet({ tip, list, rules, onSave, onRemove, onClose }) {
  const [fresh, setFresh] = useState({ id: "", about: "trabalho", title: "", text: "" }), d = tip ?? fresh, put = (p) => (tip ? onSave({ ...d, ...p }) : setFresh({ ...d, ...p }));
  const title = textProblem(d.title, { ...rules, max: TIP_LIMITS.title }), stop = !tip && !!(title || textProblem(d.text, { ...rules, max: TIP_LIMITS.text }));
  return (
    <Sheet title={tip ? "Dica da equipe" : "Dica nova"} onClose={onClose}>{(close) => (
      <>
        <Setting wide name="Assunto"><Choice label="Assunto" options={ABOUT} value={d.about} onChange={(about) => put({ about })} /></Setting>
        <TextField label="Título" value={d.title} maxLength={TIP_LIMITS.title} state={d.title && title ? "error" : "idle"} error={title} hint="Curto. Por exemplo: Água na mochila." onChange={(e) => put({ title: e.target.value })} />
        <Phrase label="Texto da dica" caption="Texto da dica" value={d.text} rules={{ ...rules, max: TIP_LIMITS.text }} onChange={(text) => put({ text })} />
        {tip && list.length > 1 && <button type="button" className={styles.link} onClick={() => { close(); onRemove(d.id); }}><Icon name="close" size={18} />Tirar esta dica</button>}
        <Button full disabled={stop} className={stop ? kit.stop : ""} onClick={() => { if (!tip) onSave({ ...d, id: newId(list, d.title), title: d.title.trim() }); close(); }}>{tip ? "Pronto" : "Pôr no mural"}</Button>
      </>
    )}</Sheet>
  );
}
export default function Tips({ draft }) {
  const [open, setOpen] = useState(null), list = draft.value("dicas"), saved = draft.saved("dicas"), tip = list.find((d) => d.id === open), set = (next) => draft.set("dicas", next);
  return (
    <Card title="Dicas da equipe" text="Ficam no mural, junto com as que as pessoas mandam. Toque em uma para mudar.">
      <Paged items={list} size={6} label="Páginas de dicas">{(slice) => <OpenRows label="Dicas da equipe" rows={slice.map((d) => ({ id: d.id, name: d.title || "Sem título", text: aboutName(d.about), edited: JSON.stringify(d) !== JSON.stringify(saved.find((x) => x.id === d.id)) }))} onOpen={setOpen} />}</Paged>
      {list.length < TIP_LIMITS.tips && <Button variant="secondary" onClick={() => setOpen(NEW)}><Icon name="plus" />Escrever uma dica</Button>}
      <p><Link href="/admin/dicas" className={styles.link}>Ver as dicas que as pessoas mandaram</Link></p>
      {(tip || open === NEW) && <TipSheet tip={tip} list={list} rules={draft.extra} onSave={(d) => set(list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? d : x)) : [d, ...list])} onRemove={(id) => set(list.filter((x) => x.id !== id))} onClose={() => setOpen(null)} />}
    </Card>
  );
}
