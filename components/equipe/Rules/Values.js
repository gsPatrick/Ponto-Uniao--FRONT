"use client";
/** Cada regra com a explicação, o campo e quando a troca passa a valer. */
import { useState } from "react";
import Select from "@/components/atoms/Select/Select";
import TextField from "@/components/molecules/TextField/TextField";
import Blank from "@/components/app/Blank/Blank";
import { Block } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import { Filters } from "@/components/equipe/Kit/Kit";
import { fieldName, fromField, ruleText, toField } from "@/lib/equipe/ruleText";
import { GROUPS, RULE_LIST, ruleError } from "@/lib/ruleList";
import styles from "./Rules.module.css";

export default function Values({ now, draft, change, undo }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("todos");
  const list = RULE_LIST.filter((r) => (group === "todos" || r.group === group) && has(`${r.name} ${r.text}`, query));
  return (
    <>
      <Filters search="Buscar regra" query={query} onQuery={setQuery} picks={[{ label: "Assunto", options: [["todos", "Todos os assuntos"], ...GROUPS], value: group, onChange: setGroup }]} />
      {!list.length && <Blank soft title="Nenhuma regra com esse nome" text="Confira a escrita ou mude o assunto." />}
      {GROUPS.map(([id, name]) => {
        const rules = list.filter((r) => r.group === id);
        return rules.length > 0 && <Block key={id} title={name}><ul className={styles.list}>{rules.map((r) => <Rule key={r.id} rule={r} now={now[r.id]} draft={draft[r.id]} onChange={(v) => change({ [r.id]: v })} onUndo={() => undo(r.id)} />)}</ul></Block>;
      })}
    </>
  );
}
function Rule({ rule, now, draft, onChange, onUndo }) {
  const [text, setText] = useState(() => toField(rule, draft ?? now));
  const changed = draft !== undefined && JSON.stringify(draft) !== JSON.stringify(now);
  const shown = draft === undefined ? toField(rule, now) : text;
  const type = (t) => { setText(t); onChange(fromField(rule, t)); };
  const error = changed && ruleError(rule.id, draft);
  return (
    <li className={changed ? styles.changed : ""}>
      <div className={styles.about}><h3>{rule.name}</h3><p>{rule.text}</p><p className={styles.when}>{rule.when}</p></div>
      <div className={styles.field}>
        {rule.options ? <Select label={rule.name} options={rule.options.map(([v, n]) => [String(v), n])} value={shown} onChange={type} />
          : <TextField tight label={fieldName(rule)} inputMode={rule.list ? "text" : "decimal"} autoComplete="off" value={shown} onChange={(e) => type(e.target.value)} state={error ? "error" : "idle"} error={error} hint={rule.list ? "Separe com ponto e vírgula." : ""} />}
        {changed && <p className={styles.was}>Antes: {ruleText(rule.id, now)}. <button type="button" onClick={onUndo}>Desfazer</button></p>}
      </div>
    </li>
  );
}
