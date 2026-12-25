"use client";
/** Dúvidas que abrem no lugar, uma por vez. items: [[pergunta, resposta]] */
import { useId, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import look from "@/components/worker/WorkerEarnings/Extract.module.css";

export default function Faq({ items, title = "Dúvidas" }) {
  const id = useId();
  const [ask, setAsk] = useState(-1);
  return (
    <Card title={title}>
      <ul className={look.faq}>{items.map(([q, a], i) => (
        <li key={q} className={i === ask ? look.open : ""}>
          <h3><button type="button" aria-expanded={i === ask} aria-controls={`${id}${i}`} onClick={() => setAsk(i === ask ? -1 : i)}>{q}<Icon name="down" size={18} /></button></h3>
          <div id={`${id}${i}`} className={look.answer}><p>{a}</p></div>
        </li>
      ))}</ul>
    </Card>
  );
}
