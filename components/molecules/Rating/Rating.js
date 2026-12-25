"use client";
import { useState } from "react";
import styles from "./Rating.module.css";

const WORDS = ["", "Ruim", "Regular", "Boa", "Muito boa", "Excelente"];

export default function Rating({ label = "Como foi a missão?", onChange, initial = 0 }) {
  const [value, setValue] = useState(initial);
  return (
    <fieldset className={styles.root}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={`${n}-${n <= value ? value : 0}`} type="button" aria-label={`${n} de 5, ${WORDS[n]}`} aria-pressed={value === n}
            className={`${styles.star} ${n <= value ? styles.on : ""}`} style={{ "--d": `${n * 45}ms` }} onClick={() => { setValue(n); onChange?.(n); }}>
            <svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3L12 17l-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z" /></svg>
          </button>
        ))}
      </div>
      <p className={styles.word} aria-live="polite">{WORDS[value] || "Toque em uma estrela"}</p>
    </fieldset>
  );
}
