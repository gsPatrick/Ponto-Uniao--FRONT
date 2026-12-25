"use client";
/** A chamada: marcar um a um ou todos de uma vez. Nada vale até salvar, e tocar de novo tira a marca, também depois. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Done, Effect, Note } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { certified, MARKS } from "@/lib/equipe/classes";
import { jobName } from "@/lib/equipe/samples";
import { count } from "@/lib/missions";
import { markClass, teamAct } from "@/services/equipe/actions";
import styles from "./Classes.module.css";

const people = (n) => count(n, "pessoa", "pessoas");
export default function Roll({ v, t, onClose }) {
  const [marks, setMarks] = useState({});
  const [done, setDone] = useState(null);
  const { run, status, problem, clear } = useAction();
  const markOf = (p) => (p.id in marks ? marks[p.id] : p.stage), changed = t.people.filter((p) => (markOf(p) || null) !== (p.stage || null));
  const { on, off } = certified(t.people, marks), job = t.curso && jobName(t.curso);
  const set = (list, mark) => { clear(); setMarks((m) => ({ ...m, ...Object.fromEntries(list.map((p) => [p.id, mark])) })); };
  const save = async () => { if (await run(() => teamAct("markClass", markClass, t, Object.fromEntries(changed.map((p) => [p.id, markOf(p)]))))) setDone({ n: changed.length, on }); };
  return (
    <Sheet title={done ? "Chamada" : "Quem veio"} onClose={onClose}>
      {(close) => done ? <Done title="Chamada salva" text={done.on && job ? `${job}: certificação liberada para ${people(done.on)}.` : `${count(done.n, "marca salva", "marcas salvas")}.`} onClose={close} /> : (
        <>
          <Note>{job ? `Concluir libera ${job} no perfil. ` : ""}Tocou errado? Toque de novo para tirar.</Note>
          <div className={styles.all}><button type="button" onClick={() => set(t.people, "concluiu")}>Todos concluíram</button><button type="button" onClick={() => set(t.people, "presente")}>Todos vieram</button><button type="button" onClick={() => set(t.people, null)}>Tirar todas</button></div>
          <ul className={styles.roll}>
            {t.people.map((p) => { const name = p.name || v.pessoa(p.id).nome, at = markOf(p); return <li key={p.id}><strong>{name}</strong><div className={styles.marks} role="group" aria-label={name}>{MARKS.map(([id, text]) => <button key={id} type="button" aria-pressed={at === id} onClick={() => set([p], at === id ? null : id)}>{text}</button>)}</div></li>; })}
          </ul>
          {changed.length > 0 && <Effect lines={[["Marcas novas", String(changed.length)], ...(on && job ? [["Ganham a certificação", people(on)]] : []), ...(off && job ? [["Perdem a certificação", people(off)]] : [])]} />}
          <Problem problem={problem} onRetry={save} onRefresh={clear} />
          <Button full status={status} onClick={changed.length ? save : close}>{changed.length ? "Salvar a chamada" : "Voltar"}</Button>
        </>
      )}
    </Sheet>
  );
}
