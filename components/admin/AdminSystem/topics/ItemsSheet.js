"use client";
/**
 * Uma lista aberta para mudar: ligar, desligar, pôr em ordem, trocar o nome e pôr mais um.
 * fields: textos além do nome, [[campo, nome na tela, regras do texto]]. nameRules: as do nome. phrase: o nome também tem dados do sistema (dúvidas).
 */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Items, Phrase, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { itemProblem, newId } from "@/lib/admin/content";
import { textProblem, withExamples } from "@/lib/admin/textCheck";
import styles from "./System.module.css";

export default function ItemsSheet({ title, about, items, fields = [], nameRules, phrase, live, need, add = "Pôr mais um", canAdd = true, blank = {}, wide, onChange, onClose }) {
  const [open, setOpen] = useState(null), [fresh, setFresh] = useState(null), item = fresh ?? items.find((i) => i.id === open);
  const put = (patch) => (fresh ? setFresh({ ...fresh, ...patch }) : onChange(items.map((i) => (i.id === item.id ? { ...i, ...patch } : i))));
  const others = items.filter((i) => i.id !== item?.id).map((i) => i.name), bad = item && (phrase ? textProblem(item.name, nameRules) : itemProblem(item.name, others, nameRules)), wrong = item && (bad || fields.map(([k, , rules]) => textProblem(item[k] ?? "", rules)).find(Boolean));
  const back = () => { setOpen(null); setFresh(null); };
  const save = () => { if (fresh) onChange([...items, { ...fresh, id: newId(items, fresh.name), name: fresh.name.trim() }]); back(); };
  return (
    <Sheet title={title} wide={wide} onClose={onClose}>{(close) => (item ? (
      <>
        {phrase ? <Phrase label="Pergunta" caption="Pergunta" look={styles.head} value={item.name} rules={nameRules} live={live} onChange={(name) => put({ name })} />
          : <TextField label="Nome" value={item.name} maxLength={60} state={item.name && bad ? "error" : "idle"} error={bad} hint="É o que aparece para escolher." onChange={(e) => put({ name: e.target.value })} />}
        {fields.map(([k, name, rules]) => <Phrase key={k} label={name} caption={name} value={item[k] ?? ""} rules={rules} live={live} onChange={(v) => put({ [k]: v })} />)}
        {need && !item.fixed && item.on && <Setting name="Obrigatório" text="Ligado, o cadastro só segue com este documento."><Toggle label="Obrigatório" value={!!item.need} onChange={(v) => put({ need: v })} /></Setting>}
        <div className={styles.fields}><Button full disabled={!!wrong} className={wrong ? kit.stop : ""} onClick={save}>{fresh ? "Pôr na lista" : "Pronto"}</Button>{fresh && <Button full variant="secondary" onClick={back}>Voltar</Button>}</div>
      </>
    ) : (
      <>
        <p className={styles.say}>{about} O desligado some da escolha, e quem já usou continua com ele.</p>
        <Items label={title} add={add} items={items.map((i) => ({ ...i, fixed: i.fixed || i.stays, name: phrase ? withExamples(i.name, live) : i.name, text: phrase ? "" : [need && i.on && (i.need || i.fixed ? "Obrigatório" : "Opcional"), i.hint].filter(Boolean).join(". ") || undefined }))}
          onChange={(next) => onChange(next.map((n) => ({ ...items.find((i) => i.id === n.id), on: n.on })))} onOpen={setOpen} onAdd={canAdd ? () => setFresh({ id: "", name: "", on: true, ...blank }) : undefined} />
        <Button full onClick={close}>Pronto</Button>
      </>
    ))}</Sheet>
  );
}
/** Linhas que abrem uma folha. rows: [{ id, name, text, edited }] */
export const OpenRows = ({ label, rows, onOpen }) => <ul className={styles.rows} aria-label={label}>{rows.map((r) => <li key={r.id}><button type="button" className={`${styles.row} ${styles.plain}`} onClick={() => onOpen(r.id)}><span><strong>{r.name}</strong>{r.text && <small>{r.text}</small>}{r.edited && <small className={styles.edited}>Mudou, falta salvar</small>}</span><Icon name="next" size={20} /></button></li>)}</ul>;
/** "5 ligados: Trânsito, Doença e mais 3" */
export const sayOn = (items) => { const on = items.filter((i) => i.on); return `${on.length} ${on.length === 1 ? "ligado" : "ligados"}: ${on.slice(0, 3).map((i) => i.name).join(", ")}${on.length > 3 ? ` e mais ${on.length - 3}` : ""}`; };
