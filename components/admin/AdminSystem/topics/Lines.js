"use client";
/** Frases em ordem, que se trocam no lugar: tocar muda, o X tira e o botão põe mais uma. one: como cada uma se chama ("Passo"). stays(i): não sai. hint(i): o que dizer dela. */
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { Phrase } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import styles from "./System.module.css";

export default function Lines({ one, items, rules, live, most, least = 1, add, stays, hint, onChange }) {
  return (
    <div className={styles.after}>
      {items.map((t, i) => (
        <div key={i} className={`${styles.follow} ${styles.line}`}>
          <Phrase label={`${one} ${i + 1}`} caption={`${one} ${i + 1}${hint?.(i) ? `, ${hint(i)}` : ""}`} value={t} rules={rules} live={live} onChange={(v) => onChange(items.map((x, k) => (k === i ? v : x)))} />
          {items.length > least && !stays?.(i) && <button type="button" className={kit.out} aria-label={`Tirar: ${one} ${i + 1}`} onClick={() => onChange(items.filter((_, k) => k !== i))}><Icon name="close" size={20} /></button>}
        </div>
      ))}
      {items.length < most && <Button variant="secondary" onClick={() => onChange([...items, ""])}><Icon name="plus" />{add}</Button>}
    </div>
  );
}
