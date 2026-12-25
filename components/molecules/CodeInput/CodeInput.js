"use client";
import { forwardRef } from "react";
import styles from "./CodeInput.module.css";

/**
 * Um campo só por trás das seis casas: colar, apagar e o preenchimento
 * automático do celular funcionam sem código extra.
 */
const CodeInput = forwardRef(function CodeInput({ value, onChange, error, done, busy, length = 6 }, ref) {
  return (
    <div>
      <div className={`${styles.root} ${error ? styles.error : ""} ${done ? styles.done : ""}`}>
        <input ref={ref} className={styles.input} value={value} inputMode="numeric" autoComplete="one-time-code" maxLength={length}
          aria-label={`Código de ${length} números`} aria-invalid={!!error} aria-describedby="codigo-nota" readOnly={busy}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))} />
        {Array.from({ length }, (_, i) => (
          <span key={i} aria-hidden="true" style={{ "--d": `${i * 45}ms` }}
            className={`${styles.cell} ${value[i] ? styles.filled : ""} ${i === Math.min(value.length, length - 1) ? styles.current : ""}`}>
            {value[i] && <span key={value[i]} className={styles.digit}>{value[i]}</span>}
          </span>
        ))}
      </div>
      <p id="codigo-nota" className={styles.note} role={error ? "alert" : undefined}>{error}</p>
    </div>
  );
});
export default CodeInput;
