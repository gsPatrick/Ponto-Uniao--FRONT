"use client";
import styles from "./Chips.module.css";

/**
 * Escolhas em etiquetas. Com `all`, value é uma lista e vazia vale "todas";
 * sem `all`, value é uma opção só.
 */
export default function Chips({ label, options, value, all, onChange }) {
  const pick = (id) => {
    if (!all) return onChange(id);
    const next = value.includes(id) ? value.filter((x) => x !== id) : [...value, id];
    onChange(next.length === options.length ? [] : next);
  };
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {all && <button type="button" aria-pressed={!value.length} onClick={() => onChange([])}>{all}</button>}
      {options.map(([id, name]) => <button key={id} type="button" aria-pressed={all ? value.includes(id) : value === id} onClick={() => pick(id)}>{name}</button>)}
    </div>
  );
}
