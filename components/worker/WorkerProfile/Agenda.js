"use client";
/** Agenda: a pessoa risca os dias em que não quer trabalhar, e as missões deles somem. */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import MonthCalendar from "@/components/molecules/MonthCalendar/MonthCalendar";
import TextField from "@/components/molecules/TextField/TextField";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import { WHAT } from "@/lib/filters";
import { addDays, count, dayShort, monthKey, role, shortDate, time } from "@/lib/missions";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { mineOf } from "@/lib/worker";
import { myClasses } from "@/lib/classes";
import { act } from "@/services/act";
import { saveAgenda } from "@/services/profile";
import { saveSetting } from "@/services/settings";
import styles from "./Agenda.module.css";

const PAGE = 5;
const AHEAD = 5;
const LONGEST = 90;
const MOST = 1000; // dias guardados, com o histórico
const DAYS = WHAT.find((w) => w.id === "dias");

/** Dias seguidos viram um período só. */
const spans = (list) => [...list].sort().reduce((out, d) => {
  const last = out.at(-1);
  if (last && addDays(last.to, 1) === d) last.to = d; else out.push({ from: d, to: d });
  return out;
}, []);

export default function Agenda({ data, settings }) {
  const { bloqueados } = settings;
  const [month, setMonth] = useState(monthKey(data.day));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tried, setTried] = useState(false);
  const mine = mineOf(data.missions).filter(({ m, me }) => !m.canceled && ["reservada", "confirmada", "presente"].includes(me.status)).map(({ m }) => m);
  const busy = mine.map((m) => m.date);
  const classes = myClasses(settings.turmas);
  const { run, status, problem } = useAction();
  const last = useRef(null);
  const save = async (list) => {
    const next = [...new Set(list)].sort();
    if (next.length > MOST) { notify("São dias demais. Libere alguns antes."); return false; }
    last.current = next;
    return run(() => act("saveAgenda", saveAgenda, next));
  };
  const pick = (d) => {
    if (bloqueados.includes(d)) return save(bloqueados.filter((x) => x !== d));
    if (busy.includes(d)) return notify("Você tem missão neste dia. Cancele antes em Missões.");
    save([...bloqueados, d]);
  };
  const next = spans(bloqueados.filter((d) => d >= data.day));
  const past = spans(bloqueados.filter((d) => d < data.day)).reverse();
  const label = (s) => (s.from === s.to ? dayShort(s.from) : `${shortDate(s.from)} a ${shortDate(s.to)}`);
  const size = (s) => { let n = 1; for (let d = s.from; d < s.to; d = addDays(d, 1)) n++; return n; };
  const limit = addDays(from || data.day, LONGEST);
  const okFrom = from >= data.day;
  const okTo = !!to && to >= from && to <= limit;

  const addSpan = async (e) => {
    e.preventDefault();
    setTried(true);
    if (!okFrom || !okTo) return;
    const days = [];
    for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
    const free = days.filter((d) => !busy.includes(d));
    if (!(await save([...bloqueados, ...free]))) return;
    setMonth(monthKey(from) > monthKey(data.day, -AHEAD) ? monthKey(data.day, -AHEAD) : monthKey(from));
    setFrom(""); setTo(""); setTried(false);
    notify(free.length < days.length ? "Marcado, menos os dias com missão." : "Período marcado.");
  };

  return (
    <div className={styles.screen}>
      <div className={styles.left}>
      <section className={styles.main}>
        <MonthCalendar month={month} first={monthKey(data.day)} last={monthKey(data.day, -AHEAD)} min={data.day} blocked={bloqueados} marked={[...busy, ...classes.map((t) => t.date)]} onMonth={setMonth} onPick={pick} />
        <Problem problem={problem} onRetry={() => save(last.current)} />
        <ul className={styles.legend}><li><i />{classes.length ? "Com missão ou turma" : "Com missão"}</li><li><i />Indisponível</li></ul>
        <p>Toque nos dias em que você não quer trabalhar. As missões deles deixam de aparecer. Isso não muda a sua pontuação.</p>
      </section>
        {mine.length > 0 && <Card title="Missões marcadas"><Paged items={mine} size={PAGE} label="Páginas de missões marcadas">{(part) => <ul className={styles.list}>{part.map((m) => <li key={m.id}><span><strong>{role(m.role).name}</strong>{dayShort(m.date)}, {time(m)}</span></li>)}</ul>}</Paged></Card>}
        {classes.length > 0 && <Card title="Turmas marcadas"><Paged items={classes} size={PAGE} label="Páginas de turmas marcadas">{(part) => <ul className={styles.list}>{part.map((t) => <li key={t.id}><span><strong>{t.name}</strong>{dayShort(t.date)}, {time(t)}</span></li>)}</ul>}</Paged></Card>}
        {past.length > 0 && <Card title="Histórico"><Paged items={past} size={PAGE} label="Páginas do histórico">{(part) => <ul className={styles.list}>{part.map((s) => <li key={s.from}><span><strong>{label(s)}</strong>{count(size(s), "dia", "dias")}</span></li>)}</ul>}</Paged></Card>}
      </div>
      <div className={styles.side}>
        <Card title="Dias indisponíveis">
          {next.length ? (
            <Paged items={next} size={PAGE} label="Páginas de dias indisponíveis">{(part) => <ul className={styles.list}>
              {part.map((s) => <li key={s.from}><span><strong>{label(s)}</strong>{count(size(s), "dia", "dias")}</span><button type="button" aria-label={`Liberar ${label(s)}`} onClick={() => save(bloqueados.filter((d) => d < s.from || d > s.to))}><Icon name="close" size={20} /></button></li>)}
            </ul>}</Paged>
          ) : <p>Nenhum dia marcado. Você vê as missões de todos os dias.</p>}
        </Card>
        <Card title="Marcar um período">
          <form className={styles.form} noValidate onSubmit={addSpan}>
            <TextField label="De" type="date" min={data.day} value={from} onChange={(e) => setFrom(e.target.value)} state={tried && !okFrom ? "error" : "idle"} error="Escolha hoje ou um dia à frente." />
            <TextField label="Até" type="date" min={from || data.day} max={limit} value={to} onChange={(e) => setTo(e.target.value)} state={tried && !okTo ? "error" : "idle"} error="Até 90 dias depois do início." />
            <Button full variant="secondary" type="submit" status={status}>Marcar</Button>
          </form>
        </Card>
        <Card title="Dias que prefere"><Chips label={DAYS.name} options={DAYS.options} all={DAYS.all} value={settings.dias} onChange={(v) => saveSetting("dias", v)} /></Card>
      </div>
    </div>
  );
}
