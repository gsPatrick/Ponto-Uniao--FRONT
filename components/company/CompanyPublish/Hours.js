"use client";
/** Horário e pessoas: de meia em meia hora. O que passa da meia-noite volta ao começo da régua. */
import Icon from "@/components/atoms/Icon/Icon";
import Stepper from "@/components/molecules/Stepper/Stepper";
import Vacancies from "@/components/molecules/Vacancies/Vacancies";
import { addDays, dayShort, endOf, hourText, nextDay, spanText } from "@/lib/missions";
import styles from "./CompanyPublish.module.css";

const DAY = 24;
const SHIFTS = [["Manhã", 8, 4], ["Tarde", 13, 4], ["Noite", 18, 4], ["Madrugada", 22, 6]];

/** Quando começa e quando termina, por extenso. */
function sentence({ days, start, hours }) {
  const at = (h) => `${Math.floor(h) % DAY === 1 ? "à" : "às"} ${hourText(h)}`;
  const [from, to] = [at(start), at(start + hours)];
  if (!nextDay({ start, hours })) return start + hours === DAY ? `Começa ${from} e termina à meia-noite.` : `Começa ${from} e termina ${to} do mesmo dia.`;
  if (days.length !== 1) return `Começa ${from} e termina ${to} do dia seguinte.`;
  return `Começa ${dayShort(days[0]).toLowerCase()}, ${from}. Termina ${dayShort(addDays(days[0], 1)).toLowerCase()}, ${to}.`;
}

export default function Hours({ form, set, rules: { HOURS_MAX, HOURS_MIN, SEATS_MAX } }) {
  const { start, hours, seats } = form;
  const over = nextDay(form);
  const today = Math.min(hours, DAY - start);
  return (
    <>
      <div className={styles.when}>
        <div className={styles.shifts} role="group" aria-label="Turnos prontos">
          {SHIFTS.filter(([, , h]) => h >= HOURS_MIN && h <= HOURS_MAX).map(([name, s, h]) => <button key={name} type="button" aria-pressed={s === start && h === hours} onClick={() => set({ start: s, hours: h })}><strong>{name}</strong>{hourText(s)} às {hourText(s + h)}</button>)}
        </div>
        <div className={styles.ruler} aria-hidden="true" style={{ "--l": start / DAY, "--w": today / DAY, "--x": Math.max(0, endOf(form) - DAY) / DAY }}><i /><i className={styles.after} /><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>
        <p className={`${styles.span} ${over ? styles.over : ""}`} aria-live="polite">{over && <Icon name="moon" size={22} />}<span><strong>{spanText(hours)} por pessoa.</strong> {sentence(form)}{hours === HOURS_MAX && ` ${spanText(HOURS_MAX)} é o máximo por missão.`}</span></p>
      </div>
      <div className={styles.steppers}>
        <Stepper label="Começa" value={start * 2} text={hourText(start)} min={0} max={DAY * 2 - 1} less="Começar meia hora antes" more="Começar meia hora depois" onChange={(v) => set({ start: v / 2 })} />
        <Stepper label={over ? "Termina no dia seguinte" : "Termina"} value={hours * 2} text={hourText(start + hours)} min={HOURS_MIN * 2} max={HOURS_MAX * 2} less="Terminar meia hora antes" more="Terminar meia hora depois" onChange={(v) => set({ hours: v / 2 })} />
        <Stepper label="Pessoas" value={seats} text={String(seats)} min={1} max={SEATS_MAX} less="Uma pessoa a menos" more="Uma pessoa a mais" onChange={(v) => set({ seats: v })} />
      </div>
      <div className={styles.seats}><Vacancies total={seats} filled={0} /></div>
    </>
  );
}
