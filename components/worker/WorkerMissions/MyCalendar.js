"use client";
/** Calendário das minhas missões: toca no dia e o que a pessoa tem nele aparece ao lado; no celular, logo embaixo. */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { Row, Rows } from "@/components/app/Page/Page";
import MonthCalendar from "@/components/molecules/MonthCalendar/MonthCalendar";
import { monthsOf } from "@/lib/myDays";
import { dayName, monthKey, role, time } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./MyCalendar.module.css";

export default function MyCalendar({ days, day, today, until, blocked, canBook, tile, onPick, onBook }) {
  const [month, setMonth] = useState(monthKey(day)), panel = useRef(null), touched = useRef(false);
  const { first, last } = monthsOf(days.marked, today, until), { missions, paid, classes } = days.on(day);
  const empty = !missions.length && !paid.length && !classes.length;
  // No celular, o dia escolhido pode ficar atrás da barra de baixo.
  useEffect(() => { if (touched.current) panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [day]);
  const pick = (d) => { touched.current = true; onPick(d); };
  return (
    <section className={styles.root} aria-label="Calendário das suas missões">
      <div className={styles.month}>
        <MonthCalendar month={month} first={first} last={last} min={`${first}-01`} today={today} picked={[day]} marked={days.marked} onMonth={setMonth} onPick={pick} />
      </div>
      <div ref={panel} className={styles.day} aria-live="polite">
        <h2>{dayName(day)}</h2>
        <div key={day} className={styles.in}>
          {missions.length > 0 && <ul>{missions.map(tile)}</ul>}
          {paid.length > 0 && <Rows>{paid.map((i, n) => <Row key={i.id ?? n} title={role(i.role).name} text={`${i.place}. Já paga`}>{brl(i.pay)}</Row>)}</Rows>}
          {classes.length > 0 && <Rows>{classes.map((t) => <Row key={t.id} title={t.name} text={`Turma presencial, ${time(t)}`} />)}</Rows>}
          {empty && <div className={styles.none}><p>{blocked.includes(day) ? "Você marcou este dia como indisponível." : "Nenhuma missão sua neste dia."}</p>
            {canBook(day) && !blocked.includes(day) && <Button variant="secondary" onClick={() => onBook(day)}>Ver missões abertas</Button>}</div>}
        </div>
      </div>
    </section>
  );
}
