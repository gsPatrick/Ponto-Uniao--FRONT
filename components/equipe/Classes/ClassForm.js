"use client";
/** Criar ou editar uma turma. Quem já se inscreveu recebe aviso quando o dia, a hora ou o lugar mudam. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Done, Effect, Text } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { checkClass, classWhen } from "@/lib/equipe/classes";
import { jobName } from "@/lib/equipe/samples";
import { clock, count, ROLES, toHours } from "@/lib/missions";
import { CLASS_SEATS } from "@/lib/rules";
import { saveClass, teamAct } from "@/services/equipe/actions";
import styles from "./Classes.module.css";

const NEW = { name: "", text: "", curso: "", place: "", how: "", date: "", from: "09:00", to: "12:00" };
export default function ClassForm({ t, onClose }) {
  const [data, setData] = useState(() => (t ? { ...NEW, ...t, date: t.date || "", from: clock(t.start ?? 9), to: clock((t.start ?? 9) + (t.hours ?? 3)), seats: String(t.seats) } : { ...NEW, seats: String(CLASS_SEATS) }));
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState(null);
  const { run, status, problem, clear } = useAction();
  const { from, to, name, text, curso, place, how, date } = data, taken = t?.people.length || 0;
  const made = { name: name.trim(), text: text.trim(), curso, place: place.trim(), how: how.trim(), date, start: toHours(from || "0:0"), hours: Math.round((toHours(to || "0:0") - toHours(from || "0:0")) * 100) / 100, seats: Number(data.seats) };
  const miss = checkClass(made), moved = taken > 0 && ["date", "start", "hours", "place"].some((k) => made[k] !== t[k]);
  const set = (k) => (e) => { clear(); setData((d) => ({ ...d, [k]: e?.target ? e.target.value : e })); };
  const save = async () => { setAsked(true); if (!miss && await run(() => teamAct("saveClass", saveClass, t, made))) setDone({ moved }); };
  const field = (k, label, more) => <TextField tight label={label} value={data[k]} autoComplete="off" onChange={set(k)} {...more} />;
  return (
    <Sheet title={done ? "Turma" : t ? "Editar turma" : "Criar turma"} onClose={onClose}>
      {(close) => done ? <Done title={t ? "Turma salva" : "Turma criada"} text={done.moved ? `Avisamos ${count(taken, "pessoa inscrita", "pessoas inscritas")}.` : t ? "As mudanças já aparecem em Cursos." : "Ela já aparece em Cursos para quem trabalha."} onClose={close} /> : (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
          {field("name", "Nome do curso", { maxLength: 60 })}
          <Text label="O que a pessoa vai aprender" value={text} max={300} onChange={set("text")} />
          <Select label="Função que o curso libera" options={[["", "Não libera função"], ...ROLES.map((r) => [r.id, `Libera ${r.name}`])]} value={curso} onChange={set("curso")} />
          {field("date", "Dia", { type: "date" })}
          <div className={styles.two}>{field("from", "Começa", { type: "time" })}{field("to", "Termina", { type: "time" })}</div>
          {field("place", "Endereço", { maxLength: 200 })}
          {field("how", "O que levar, se precisar", { maxLength: 300 })}
          {field("seats", "Lugares", { inputMode: "numeric", maxLength: 3, hint: taken ? `${count(taken, "pessoa já se inscreveu", "pessoas já se inscreveram")}.` : "" })}
          {!miss && <Effect lines={[["Quando", classWhen(made)], ["Libera ao concluir", curso ? jobName(curso) : "Nenhuma função"], ...(made.seats < taken ? [["Novas inscrições", "Fechadas"], [count(taken, "pessoa inscrita", "pessoas inscritas"), "Ninguém sai da turma"]] : []), ...(moved ? [["Quem já se inscreveu", "Recebe um aviso"]] : [])]} />}
          {asked && miss && <p className={styles.miss} role="alert">{miss}</p>}
          <Problem problem={problem} onRetry={save} onRefresh={clear} />
          <Button full type="submit" status={status}>{t ? "Salvar turma" : "Criar turma"}</Button>
        </form>
      )}
    </Sheet>
  );
}
