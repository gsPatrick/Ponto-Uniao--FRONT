"use client";
/**
 * CompanyDay: a linha do dia. Cada missão ocupa o próprio horário e os lugares
 * se enchem dentro dela.
 *
 * Espaço largo:   régua de horas; o ponto corre até a hora de agora.
 * Vira a noite:   a régua passa da meia-noite e, no dia seguinte, começa à 0h.
 * Espaço estreito: a mesma lista, uma missão embaixo da outra, por horário.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Paged from "@/components/molecules/Paged/Paged";
import DayStrip from "@/components/molecules/DayStrip/DayStrip";
import { covers, ended, endsAt, stateOf } from "@/components/company/CompanyTeam/state";
import { isLive, openSeats, plural } from "@/lib/company";
import { addDays, dayName, endOf, hourText, nextDay, role, time, today } from "@/lib/missions";
import styles from "./CompanyDay.module.css";

const DAYS = 7;
const PAGE = 9;
const SHOWN = 6;
const [OPEN, CLOSE] = [7, 21];
const nowHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

const SLIM = 0.2; // parte da régua que uma missão curta ocupa no mínimo, para o texto caber

/** Lugar de cada missão na régua. As que se cruzam vão para linhas diferentes. */
function lanes(list, day, from, to) {
  const ends = [];
  return list.map((m) => {
    const ago = m.date === day ? 0 : 24; // começou na véspera
    const start = Math.max(0, m.start - ago);
    const wide = Math.max((endOf(m) - ago - start) / (to - from), SLIM);
    const left = Math.min((start - from) / (to - from), 1 - wide);
    let lane = ends.findIndex((end) => end <= left + 0.0001);
    if (lane < 0) lane = ends.length;
    ends[lane] = left + wide;
    return { m, lane, left: left * 100, wide: wide * 100, ago };
  });
}
const when = (m, ago) => (ago ? `Da noite anterior, até as ${endsAt(m)}` : `${time(m)}${nextDay(m) ? " do dia seguinte" : ""}`);

/** publish: quem usa a conta pode publicar? */
export default function CompanyDay({ missions, day, picked, publish = true, onDay, onMission }) {
  const [now, setNow] = useState(nowHour);
  useEffect(() => { const t = setInterval(() => setNow(nowHour()), 30000); return () => clearInterval(t); }, []);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(day, i));
  const on = (d) => missions.filter((m) => m.date === d && !m.canceled);
  // Da noite anterior, enquanto há alguém para mostrar.
  const tail = (d) => missions.filter((m) => m.date !== d && covers(m, d) && !m.canceled && (m.people.length > 0 || !ended(m)));
  const missing = (d) => on(d).reduce((t, m) => t + openSeats(m), 0);
  const full = (d) => on(d).length > 0 && on(d).every((m) => m.people.length >= m.seats);
  const list = [...tail(picked), ...on(picked)];
  const from = tail(picked).length ? 0 : Math.floor(Math.min(OPEN, ...list.map((m) => m.start)));
  const to = Math.ceil(Math.max(CLOSE, ...on(picked).map(endOf)));
  const at = (h) => ((h - from) / (to - from)) * 100;
  const hours = Array.from({ length: Math.floor((to - from) / 2) + 1 }, (_, i) => from + i * 2);
  const live = picked === today() && now >= from && now <= to;

  return (
    <section className={styles.root} aria-label="Missões por dia">
      <div className={styles.days}>
        <DayStrip label="Escolha o dia" days={days} selected={picked} on={days.filter(full)} onPick={onDay} dim={(d) => !on(d).length && !tail(d).length}
          tag={(d) => (!on(d).length ? (tail(d).length ? `Até ${endsAt(tail(d)[0])}` : "Livre") : missing(d) ? plural(missing(d), "lugar", "lugares") : full(d) ? "Cheio" : "Hoje")}
          hint={(d) => (on(d).length ? `${plural(on(d).length, "missão", "missões")}, ${missing(d) ? `${plural(missing(d), "lugar aberto", "lugares abertos")}` : full(d) ? "equipe completa" : "já começou"}` : tail(d).length ? "missão da noite anterior" : "sem missões")} />
      </div>
      <div key={picked} className={styles.board}>
        <div className={styles.head}>
          <h2>{dayName(picked)}</h2>
          {list.length > 0 && <p>{plural(list.length, "missão", "missões")}</p>}
        </div>
        {!list.length ? (
          <div className={styles.none}>
            <BrandMark state="empty" />
            <p>Nenhuma missão neste dia.{publish && " Você escolhe o horário e quantas pessoas precisa."}</p>
            {publish && <Button as={Link} href={`/empresa/nova?dia=${picked}`}>Publicar missão</Button>}
          </div>
        ) : (
          <Paged items={list} size={PAGE} label="Páginas de missões do dia" className={styles.pages}>{(part, page) => { const placed = lanes(part, picked, from, to); return <div key={page} className={styles.time} style={{ "--rows": Math.max(...placed.map((p) => p.lane)) + 1 }}>
            <div className={styles.ruler} aria-hidden="true">{hours.map((h) => <span key={h} style={{ left: `${at(h)}%` }}>{hourText(h)}</span>)}</div>
            {live && <i className={styles.now} style={{ "--x": `${at(now)}%` }} aria-hidden="true" />}
            <ul>
              {placed.map(({ m, lane, left, wide, ago }, n) => {
                const taken = Math.min(m.people.length, m.seats);
                const marks = Math.min(m.seats, SHOWN);
                return (
                  <li key={m.id} style={{ "--l": `${left}%`, "--w": `${wide}%`, "--row": lane + 1, "--n": n }}>
                    <button type="button" className={isLive(m) ? styles.live : ""} onClick={() => onMission(m.id)}>
                      <span className={styles.name}><strong>{role(m.role).name}</strong><span>{when(m, ago)}</span></span>
                      <span className={styles.unit} title={m.unit}>{m.unit}</span>
                      <span className={styles.seats} aria-hidden="true">
                        {Array.from({ length: marks }, (_, i) => <span key={`${i}-${i < taken}`} style={{ "--d": `${420 + n * 110 + i * 90}ms` }}><BrandMark state={i < taken ? "join" : "empty"} /></span>)}
                        {m.seats > SHOWN && <b>+{m.seats - SHOWN}</b>}
                      </span>
                      <span className={styles.status}>{stateOf(m)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>; }}</Paged>
        )}
      </div>
    </section>
  );
}
