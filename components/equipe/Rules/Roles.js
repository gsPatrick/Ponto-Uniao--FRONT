"use client";
/** Funções: nome, valor da hora e se ainda podem ser publicadas. Função usada não some: desliga. */
import { useState } from "react";
import Switch from "@/components/atoms/Switch/Switch";
import TextField from "@/components/molecules/TextField/TextField";
import { Cash, Note } from "@/components/equipe/Kit/Kit";
import { asMoney, toMoney } from "@/lib/equipe/say";
import styles from "./Rules.module.css";

export default function Roles({ now, draft, change }) {
  return (
    <>
      <Note>Vale para as missões publicadas depois da troca. As já publicadas mantêm o nome e o valor da hora.</Note>
      <ul className={`${styles.list} ${styles.roles}`}>{now.ROLES.map((r) => <Role key={r.id} now={r} draft={draft.ROLES?.[r.id]} onChange={(p) => change({ ROLES: { [r.id]: { ...draft.ROLES?.[r.id], ...p } } })} />)}</ul>
    </>
  );
}
function Role({ now, draft, onChange }) {
  const r = { ...now, ...draft };
  const [rate, setRate] = useState(asMoney(r.rate || 0));
  const good = r.rate >= 1 && r.rate <= 1000;
  return (
    <li className={draft && JSON.stringify(r) !== JSON.stringify(now) ? styles.changed : ""}>
      <TextField tight label="Função" value={r.name} maxLength={40} autoComplete="off" onChange={(e) => onChange({ name: e.target.value })} state={r.name.trim() ? "idle" : "error"} error="Digite o nome da função." />
      <Cash label="Valor da hora" value={draft?.rate === undefined ? asMoney(now.rate) : rate} onChange={(t) => { setRate(t); onChange({ rate: toMoney(t) ?? 0 }); }} error={!good && "Use de R$ 1 a R$ 1.000."} />
      <Switch checked={!r.inactive} onChange={(on) => onChange({ inactive: !on })} label="Pode ser publicada" />
    </li>
  );
}
