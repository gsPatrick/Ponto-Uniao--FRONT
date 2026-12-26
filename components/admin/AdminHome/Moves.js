"use client";
/** Movimento por dia. Todos os dias do período aparecem, também os que não tiveram missão. */
import { useEffect, useState } from "react";
import PayChart from "@/components/organisms/PayChart/PayChart";
import { addDays, parse } from "@/lib/missions";
import styles from "./Moves.module.css";

const WIDE = [["(min-width: 1200px)", 15], ["(min-width: 600px)", 10]], PHONE = 7;
const spanNow = () => WIDE.find(([q]) => window.matchMedia(q).matches)?.[1] || PHONE;
const say = (n) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "missão" : "missões"}`;

export default function Moves({ days, period, className }) {
  const by = new Map(days.map((d) => [d.dia, d])), all = [];
  for (let d = period.de; d <= period.ate; d = addDays(d, 1)) all.push(by.get(d) || { dia: d, missoes: 0, feitas: 0 });
  const [at, setAt] = useState(all.length - 1);
  const [span, setSpan] = useState(PHONE);
  useEffect(() => { const on = () => setSpan(spanNow()); on(); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, []);
  const day = all[Math.min(at, all.length - 1)], sum = all.reduce((n, d) => n + d.missoes, 0);
  return (
    <section className={`${styles.root} ${className}`}>
      <div className={styles.head}><h2>Movimento por dia</h2><p>{sum ? `${say(sum)} em ${all.length} dias` : `Nenhuma missão em ${all.length} dias`}</p></div>
      <p className={styles.day} aria-live="polite"><strong>{parse(day.dia).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</strong>{day.missoes ? `${say(day.missoes)}, ${day.feitas.toLocaleString("pt-BR")} ${day.feitas === 1 ? "pessoa trabalhou" : "pessoas trabalharam"}` : "Nenhuma missão neste dia"}</p>
      <PayChart weeks={all.map((d) => ({ date: d.dia, total: d.missoes, empty: !d.missoes }))} at={Math.min(at, all.length - 1)} onAt={setAt} span={span} say={say} none="nenhuma missão" label="Missões por dia" className={styles.chart} />
    </section>
  );
}
