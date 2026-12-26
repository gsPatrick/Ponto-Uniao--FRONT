"use client";
/** Criar ou mudar uma turma com quase nada para escrever: função, dia, hora e lugares são de tocar. O nome já vem pronto. */
import { useEffect, useRef, useState } from "react";
import { After, Amount, Setting } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Chips from "@/components/molecules/Chips/Chips";
import MonthCalendar from "@/components/molecules/MonthCalendar/MonthCalendar";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Stepper from "@/components/molecules/Stepper/Stepper";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIMITS, begun, classErrors, classWhen, movedText } from "@/lib/admin/classes";
import { ROLES, addDays, hourText, monthKey, role, spanText, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { NEW, saveClass } from "@/services/admin/cursos";
import styles from "./AdminClasses.module.css";

const OTHER = "outro", HOW = "Leve um documento com foto.", AHEAD = 365;
const titleOf = (id) => (id ? `${role(id)?.name || ""} na prática` : "");
export default function ClassForm({ old, used, onClose }) {
  const [d, setD] = useState(() => (old ? { ...old } : { ...NEW(), how: HOW, place: used[0] || "" })), [asked, setAsked] = useState(false), [free, setFree] = useState(!used.includes(d.place)), [month, setMonth] = useState((d.date || today()).slice(0, 7));
  const { run, status, problem, clear } = useAction(), root = useRef(null), started = !!old && begun(old), errors = classErrors(d, { started }), show = asked ? errors : {}, n = old?.people.length || 0;
  const set = (more) => { clear(); setD((x) => ({ ...x, ...more })); }, moved = old && n > 0 ? movedText(old, d) : "", fewer = n > d.seats;
  const pick = (curso) => set({ curso, ...((!d.name || d.name === titleOf(d.curso)) && { name: titleOf(curso) }) });
  useEffect(() => { if (asked) root.current?.querySelector("[role=alert]")?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [asked]);
  const field = (k, label, max, more) => <TextField tight label={label} value={d[k]} maxLength={max} autoComplete="off" state={show[k] ? "error" : "idle"} error={show[k]} onChange={(e) => set({ [k]: e.target.value })} {...more} />;
  const save = async (close) => {
    if (Object.keys(errors).length) { setAsked(false); requestAnimationFrame(() => setAsked(true)); return; }
    if (await run(() => act("saveClass", saveClass, old?.id, d))) { notify(old ? "Turma salva." : "Turma criada."); close(); }
  };
  return (
    <Sheet title={old ? "Mudar a turma" : "Criar turma"} onClose={onClose}>{(close) => (
      <form ref={root} className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); save(close); }}>
        <section><h3>O que a turma ensina</h3><Select label="Função que a turma libera" options={[["", "Não libera função"], ...ROLES.filter((r) => !r.inactive || r.id === d.curso).map((r) => [r.id, `Libera ${r.name}`])]} value={d.curso} onChange={pick} />{field("name", "Nome da turma", LIMITS.name)}</section>
        <section><h3>Quando</h3>
          {started ? <p>A turma já começou. O dia e o horário não mudam mais.</p> : <>
            <MonthCalendar month={month} first={today().slice(0, 7)} last={monthKey(addDays(today(), AHEAD))} min={today()} marked={[]} picked={d.date ? [d.date] : []} trim onMonth={setMonth} onPick={(date) => set({ date })} />
            {show.date && <p className={styles.wrong} role="alert">{show.date}</p>}
            <div className={styles.two}>
              <Stepper label="Começa" value={d.start * 2} text={hourText(d.start)} min={0} max={47} less="Começar meia hora antes" more="Começar meia hora depois" onChange={(v) => set({ start: v / 2 })} />
              <Stepper label="Duração" value={d.hours * 2} text={spanText(d.hours)} min={LIMITS.hours[0] * 2} max={LIMITS.hours[1] * 2} less="Meia hora a menos" more="Meia hora a mais" onChange={(v) => set({ hours: v / 2 })} />
            </div>
          </>}
        </section>
        <section><h3>Onde</h3>
          {used.length > 0 && <Chips label="Endereço" options={[...used.map((p) => [p, p]), [OTHER, "Outro endereço"]]} value={free ? OTHER : d.place} onChange={(v) => { setFree(v === OTHER); set({ place: v === OTHER ? "" : v }); }} />}
          {(free || !used.length) && field("place", "Endereço completo", LIMITS.place)}
        </section>
        <Setting name="Lugares" text={fewer ? `${n} pessoas já se inscreveram. Ninguém sai: só fecham novas inscrições.` : "Quantas pessoas podem se inscrever."}><Amount label="Lugares" value={d.seats} unit="lugares" min={LIMITS.seats[0]} max={LIMITS.seats[1]} onChange={(seats) => set({ seats })} /></Setting>
        <section><h3>Se quiser contar mais</h3>{field("text", "O que a pessoa vai aprender", 300)}{field("how", "O que levar", 300)}</section>
        {d.date && !errors.date && <After items={[`${classWhen(d)}, ${old ? "com as mudanças" : "a turma aparece em Cursos para quem trabalha"}.`, moved && `Mudou ${moved}: ${n === 1 ? "a pessoa inscrita recebe" : `as ${n} pessoas inscritas recebem`} um aviso.`, d.curso && `Quem concluir pode fazer missões de ${role(d.curso)?.name}.`]} />}
        <Problem problem={problem} onRetry={() => save(close)} />
        <div className={styles.end}><Button full type="submit" status={status}>{old ? "Salvar turma" : "Criar turma"}</Button></div>
      </form>
    )}</Sheet>
  );
}
