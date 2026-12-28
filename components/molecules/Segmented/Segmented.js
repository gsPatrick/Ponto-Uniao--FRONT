"use client";
import styles from "./Segmented.module.css";

/** Opções lado a lado. O fundo desliza até a escolhida. */
export default function Segmented({ options, value, onChange, label }) {
  const index = options.findIndex((o) => o.id === value); // -1: nenhuma escolhida, o fundo some
  return (
    <div className={styles.root} role="group" aria-label={label} style={{ "--n": options.length, "--i": Math.max(0, index) }}>
      <span className={`${styles.thumb} ${index < 0 ? styles.none : ""}`} aria-hidden="true" />
      {options.map((o) => (
        <button key={o.id} type="button" data-guia={`aba:${o.id}`} aria-pressed={o.id === value}
          className={`${styles.option} ${o.id === value ? styles.active : ""}`} onClick={(e) => onChange(o.id, e)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}
