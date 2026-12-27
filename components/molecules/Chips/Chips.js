"use client";
import useRow from "@/hooks/useRow";
import styles from "./Chips.module.css";

/**
 * Escolhas em etiquetas. Com `all`, value é uma lista e vazia vale "todas";
 * sem `all`, value é uma opção só. Opção: [id, nome, quantos?].
 * row: no celular, uma linha só, que rola de lado.
 */
export default function Chips({ label, options, value, all, row, onChange }) {
  const ref = useRow(all ? value.join() : value);
  const pick = (id) => {
    if (!all) return onChange(id);
    const next = value.includes(id) ? value.filter((x) => x !== id) : [...value, id];
    onChange(next.length === options.length ? [] : next);
  };
  return (
    <div ref={row ? ref : undefined} className={`${styles.chips} ${row ? styles.row : ""}`} role="group" aria-label={label}>
      {all && <button type="button" aria-pressed={!value.length} onClick={() => onChange([])}>{all}</button>}
      {options.map(([id, name, n]) => <button key={id} type="button" aria-pressed={all ? value.includes(id) : value === id} onClick={() => pick(id)}>{name}{n !== undefined && <span className={styles.n}> {n}</span>}</button>)}
    </div>
  );
}
