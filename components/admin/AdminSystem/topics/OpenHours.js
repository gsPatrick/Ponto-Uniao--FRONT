"use client";
/** O horário de atendimento, sem escrever: toca nos dias e escolhe quando abre e quando fecha. wrong: o aviso de que falta. value e onChange: a frase pronta, de lib/admin/openHours.js. */
import { useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { DAYS, END, FRESH, hourText, READY, readHours, SHORT, STEP, writeHours } from "@/lib/admin/openHours";
import styles from "./OpenHours.module.css";

const MOST = 3;
const hours = (low, high) => Array.from({ length: (high - low) / STEP + 1 }, (_, i) => low + i * STEP).map((m) => [String(m), hourText(m)]);
export default function OpenHours({ value, wrong, onChange }) {
  const [mine, setMine] = useState([FRESH]);
  // Linha nova, ainda sem dia, só existe aqui. Se a frase mudou por fora (Desfazer), vale a de fora.
  const rows = writeHours(mine) === value ? mine : readHours(value) ?? [FRESH], other = value && writeHours(rows) !== value;
  const put = (next) => { setMine(next); onChange(writeHours(next)); };
  const edit = (i, patch) => put(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  // Um dia vale em um horário só: tocar nele aqui tira da outra linha.
  const days = (i, list) => put(rows.map((r, k) => ({ ...r, days: k === i ? list : r.days.filter((d) => !list.includes(d)) })));
  const used = rows.flatMap((r) => r.days);
  return (
    <div className={styles.root} data-falta={wrong ? "" : undefined}>
      <span className={styles.icon} aria-hidden="true"><Icon name="clock" size={22} /></span>
      <div className={styles.body} role="group" aria-label="Horário de atendimento">
        <strong>Horário de atendimento</strong>
        {rows.map((r, i) => (
          <div key={i} className={styles.row}>
            <div className={kit.week}>{SHORT.map((n, d) => <button key={n} type="button" aria-label={DAYS[d]} aria-pressed={r.days.includes(d)} onClick={() => days(i, r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d])}>{n}</button>)}</div>
            {r.days.length > 0 && (
              <div className={styles.time}>
                <div><span aria-hidden="true">Abre</span><Select label="Abre" value={String(r.from)} options={hours(0, END - STEP)} onChange={(v) => edit(i, { from: Number(v), to: Math.max(r.to, Number(v) + STEP) })} /></div>
                <div><span aria-hidden="true">Fecha</span><Select label="Fecha" value={String(r.to)} options={hours(r.from + STEP, END)} onChange={(v) => edit(i, { to: Number(v) })} /></div>
              </div>
            )}
            {!r.days.length && i === 0 && rows.length === 1 && <div className={styles.ready}>{READY.map(([name, list]) => <button key={name} type="button" onClick={() => days(0, list)}>{name}</button>)}</div>}
            {i > 0 && <button type="button" className={styles.link} onClick={() => put(rows.filter((_, k) => k !== i))}>Tirar este horário</button>}
          </div>
        ))}
        {used.length > 0 && used.length < 7 && rows.length < MOST && rows.every((r) => r.days.length) && <button type="button" className={styles.link} onClick={() => setMine([...rows, { ...FRESH }])}>Outro horário para outros dias</button>}
        <p className={`${styles.say} ${wrong ? styles.bad : ""}`} aria-live="polite">{wrong || (other ? `Hoje está escrito: “${value}”. Toque nos dias para trocar.` : value ? `Vai aparecer assim: ${value}.` : "Toque nos dias em que você atende. Sem nenhum, o horário não aparece.")}</p>
      </div>
    </div>
  );
}
