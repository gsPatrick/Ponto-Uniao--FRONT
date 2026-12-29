"use client";
/** Horário e pessoas: escolhe o início e o fim, de meia em meia hora, ou toca em quantas horas dura. O que passa da meia-noite volta ao começo da régua. */
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import Stepper from "@/components/molecules/Stepper/Stepper";
import Vacancies from "@/components/molecules/Vacancies/Vacancies";
import { addDays, dayShort, endOf, hourText, nextDay, spanText } from "@/lib/missions";
import styles from "./CompanyPublish.module.css";

const DAY = 24;
const SHIFTS = [["Manhã", 8, 4], ["Tarde", 13, 4], ["Noite", 18, 4], ["Madrugada", 22, 6]];

const HALVES = Array.from({ length: DAY * 2 }, (_, i) => [String(i / 2), hourText(i / 2)]);
/** Os fins possíveis para este início, com a duração do lado. */
const endsOf = (start, min, max) => Array.from({ length: Math.round((max - min) * 2) + 1 }, (_, i) => min + i / 2).map((h) => [String(h), `${start + h === DAY ? "Meia-noite" : hourText(start + h)}${start + h > DAY ? " do dia seguinte" : ""} (${spanText(h)})`]);
/** De 2 a 10 horas, dentro do que a regra aceita. */
const lengths = (min, max) => Array.from({ length: 9 }, (_, i) => i + 2).filter((h) => h >= min && h <= max);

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
  // Mudar o início mantém o fim, se ainda couber: quem escolheu "até as 18h" continua saindo às 18h.
  const begin = (v) => { const next = Number(v), left = ((start + hours - next) % DAY + DAY) % DAY; set({ start: next, hours: left >= HOURS_MIN && left <= HOURS_MAX ? left : hours }); };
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
        <div className={styles.time}><span aria-hidden="true">Começa</span><Select label="Começa" options={HALVES} value={String(start)} onChange={begin} /></div>
        <div className={styles.time}><span aria-hidden="true">Termina</span><Select label="Termina" options={endsOf(start, HOURS_MIN, HOURS_MAX)} value={String(hours)} onChange={(v) => set({ hours: Number(v) })} /></div>
        <Stepper label="Pessoas" value={seats} text={String(seats)} min={1} max={SEATS_MAX} less="Uma pessoa a menos" more="Uma pessoa a mais" onChange={(v) => set({ seats: v })} />
      </div>
      <div className={styles.lengths} role="group" aria-label="Quantas horas dura">
        {lengths(HOURS_MIN, HOURS_MAX).map((h) => <button key={h} type="button" aria-pressed={h === hours} aria-label={spanText(h)} onClick={() => set({ hours: h })}>{h}h</button>)}
      </div>
      <div className={styles.seats}><Vacancies total={seats} filled={0} /></div>
    </>
  );
}
