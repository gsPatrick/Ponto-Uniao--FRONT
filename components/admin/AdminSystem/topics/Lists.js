"use client";
/** Motivos e listas: as opções que as pessoas, as empresas e a própria equipe escolhem. */
import { useState } from "react";
import { Card, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import { LISTS, TEAM_LISTS } from "@/lib/admin/content";
import ItemsSheet, { OpenRows, sayOn } from "./ItemsSheet";

const GROUPS = [...new Set(LISTS.map((l) => l.group))];
export default function Lists() {
  const draft = useContentDraft("listas"), [open, setOpen] = useState(null), list = LISTS.find((l) => l.id === open), team = TEAM_LISTS.find(([id]) => id === open);
  return (
    <div className={kit.topic}>
      {GROUPS.map((g) => <Card key={g} title={g}><OpenRows label={g} rows={LISTS.filter((l) => l.group === g).map((l) => ({ id: l.id, name: l.name, text: sayOn(draft.value(l.id)), edited: draft.touched(l.id) }))} onOpen={setOpen} /></Card>)}
      <Card title="Você" text="Os botões que aparecem quando você diz não. O motivo vai inteiro no aviso, para a pessoa ler."><OpenRows label="Motivos da equipe" rows={TEAM_LISTS.map(([id, name]) => ({ id, name, text: sayOn(draft.value(id)), edited: draft.touched(id) }))} onOpen={setOpen} /></Card>
      <SaveBar {...draft.bar} />
      {team && <ItemsSheet title={team[1]} about={`${team[2]}. “Outro motivo” sempre aparece no fim.`} items={draft.value(open)} nameRules={{ ...draft.extra, min: 10 }} onChange={(v) => draft.set(open, v)} onClose={() => setOpen(null)} />}
      {list && <ItemsSheet title={list.name} about={`Aparece ${list.where[0].toLowerCase()}${list.where.slice(1)}.`} items={draft.value(open)} nameRules={draft.extra} onChange={(v) => draft.set(open, v)} onClose={() => setOpen(null)} />}
    </div>
  );
}
