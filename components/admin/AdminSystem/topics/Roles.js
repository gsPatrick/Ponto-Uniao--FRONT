"use client";
/** Funções e valores: a lista, o que cada uma tem de diferente do geral e a criação de uma nova. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Amount, Choice, Items, Part, Rule, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft, { sayChange } from "@/hooks/useRuleDraft";
import { MOST_ROLES, newRole, ownOf, ROLE_PARTS } from "@/lib/admin/roles";
import { PLACED } from "@/lib/admin/ruleTopics";
import { sayRule } from "@/lib/admin/units";
import { RULE } from "@/lib/ruleList";
import { SEALS } from "@/lib/rules";
import { useContent } from "@/services/admin/conteudos";
import { brl } from "@/lib/themes";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const LOOK = Object.fromEntries(PLACED.map(({ topic, own, show, name, text, ...r }) => [r.id, r]));
const about = (r) => [`${brl(r.rate)} por hora`, r.training && "pede curso", r.seal && "pede conquista", ownOf(r).length > 0 && `${ownOf(r).length} ${ownOf(r).length === 1 ? "ajuste próprio" : "ajustes próprios"}`].filter(Boolean).join(", ");

function RoleSheet({ role, saved, draft, onChange, onClose }) {
  const general = draft.values, own = role.rules ?? {}, put = (patch) => onChange({ ...role, ...patch });
  const setOwn = (id, v) => { const { [id]: gone, ...rest } = own, next = v === undefined ? rest : { ...rest, [id]: v }; if (Object.keys(next).length) put({ rules: next }); else { const { rules, ...bare } = role; onChange(bare); } };
  // O mesmo formato do rascunho geral, com o valor da função por cima.
  const mine = { role: role.id, values: { ...general, ...own }, value: (id) => own[id] ?? general[id], was: () => undefined, undo: () => {}, set: setOwn };
  return (
    <Sheet title={role.name || "Função"} onClose={onClose}>{(close) => (
      <>
        <TextField label="Nome da função" value={role.name} maxLength={40} state={role.name.trim() ? "idle" : "error"} error="Escreva um nome." hint="Aparece para as pessoas e as empresas." onChange={(e) => put({ name: e.target.value })} />
        <div>
          <Setting name="Valor da hora" text="O que a pessoa recebe por hora." example={`Uma missão de 4 horas paga ${brl(role.rate * 4)} à pessoa.`} was={saved && saved.rate !== role.rate ? brl(saved.rate) : undefined} onUndo={() => put({ rate: saved.rate })}><Amount label="Valor da hora" value={role.rate} unit="R$" min={1} max={1000} step={0.01} onChange={(rate) => put({ rate })} /></Setting>
          <Setting name="Pede curso" text="Só reserva quem fez o curso ou enviou a carteira de trabalho."><Toggle label="Pede curso" value={!!role.training} onChange={(on) => { const { training, ...rest } = role; onChange(on ? { ...rest, training: true } : rest); }} /></Setting>
          <Setting wide name="Pede conquista" text="Para funções que precisam de mais confiança."><Choice label="Pede conquista" value={role.seal ?? ""} options={[["", "Não pede"], ...SEALS.map((s) => [s.id, s.name])]} onChange={(seal) => { const { seal: gone, ...rest } = role; onChange(seal ? { ...rest, seal } : rest); }} /></Setting>
        </div>
        <p className={styles.say}>Daqui para baixo, tudo segue o geral. Ligue só o que for diferente nesta função.</p>
        {ROLE_PARTS.map(([title, rows]) => (
          <Part key={title} title={title}>{rows.map(([id, name]) => {
            const on = own[id] !== undefined && own[id] !== null;
            return on ? <div key={id} className={styles.own}><Rule id={id} draft={mine} {...LOOK[id]} name={name} text="" /><button type="button" className={styles.link} onClick={() => setOwn(id, undefined)}>Voltar ao geral: {sayRule(RULE[id], general[id])}</button></div>
              : <div key={id} className={styles.follow}><span><strong>{name}</strong><small>Segue o geral: {sayRule(RULE[id], general[id])}</small></span><button type="button" className={styles.link} aria-label={`Mudar só nesta função: ${name}`} onClick={() => setOwn(id, general[id])}>Mudar</button></div>;
          })}</Part>
        ))}
        <Button full onClick={close}>Pronto</Button>
      </>
    )}</Sheet>
  );
}
function NewRole({ list, onAdd, onClose }) {
  const [name, setName] = useState(""), [rate, setRate] = useState(18), twin = list.some((r) => r.name.trim().toLowerCase() === name.trim().toLowerCase()), ok = name.trim().length > 1 && !twin;
  return (
    <Sheet title="Função nova" onClose={onClose}>{(close) => (
      <>
        <TextField label="Nome da função" value={name} maxLength={40} state={twin ? "error" : "idle"} error="Já existe uma função com este nome." hint="Por exemplo: Cafeteria." onChange={(e) => setName(e.target.value)} />
        <Setting name="Valor da hora" text="O que a pessoa recebe por hora." example={`Uma missão de 4 horas paga ${brl(rate * 4)} à pessoa.`}><Amount label="Valor da hora" value={rate} unit="R$" min={1} max={1000} step={0.01} onChange={setRate} /></Setting>
        <p className={styles.say}>O resto segue o geral. Depois, abra a função para mudar o que quiser.</p>
        <Button full disabled={!ok} className={ok ? "" : kit.stop} onClick={() => { onAdd(newRole(list, name, rate)); close(); }}>Criar função</Button>
      </>
    )}</Sheet>
  );
}
export default function Roles() {
  const draft = useRuleDraft("funcoes"), [open, setOpen] = useState(null), list = draft.value("ROLES"), role = list.find((r) => r.id === open), set = (next) => draft.set("ROLES", next);
  const order = (items) => set(items.map((it) => { const { inactive, ...r } = list.find((x) => x.id === it.id); return it.on ? r : { ...r, inactive: true }; }));
  const courses = useContent().value("cursos"), bare = list.find((r) => r.training && !courses.some((c) => c.id === r.id));
  const changed = sayChange("ROLES", draft.saved.ROLES, list).length;
  return (
    <div className={kit.topic}>
      <RuleCards topic="funcoes" draft={draft} own={{ ROLES: (
        <>
          <p className={`${styles.say} ${styles.lead}`}>Toque em uma função para mudar o valor. Desligada, ela some de Publicar, e as missões que já existem continuam.</p>
          <Items label="Funções" add="Criar função" items={list.map((r) => ({ id: r.id, name: r.name, text: about(r), on: !r.inactive }))} onChange={order} onOpen={setOpen} onAdd={list.length < MOST_ROLES ? () => setOpen("+") : undefined} />
          {changed > 0 && <button type="button" className={styles.link} onClick={() => draft.undo("ROLES")}><Icon name="turn" size={18} />Voltar as funções ao que eram antes</button>}
        </>
      ) }} />
      <SaveBar {...draft.bar} problem={draft.bar.problem || (bare ? `Crie antes o curso de ${bare.name}, em Cursos. Sem ele, ninguém consegue reservar.` : "")} />
      {open === "+" && <NewRole list={list} onAdd={(r) => set([...list, r])} onClose={() => setOpen(null)} />}
      {role && <RoleSheet role={role} saved={draft.saved.ROLES.find((r) => r.id === role.id)} draft={draft} onChange={(next) => set(list.map((r) => (r.id === next.id ? next : r)))} onClose={() => setOpen(null)} />}
    </div>
  );
}
