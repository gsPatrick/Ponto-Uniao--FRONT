"use client";
import { forwardRef } from "react";
import styles from "./CodeInput.module.css";

/**
 * Um campo só por trás das seis casas: colar, apagar e o preenchimento
 * automático do celular funcionam sem código extra.
 * secret: o código do aplicativo. Mostra um ponto no lugar do número. Não é campo de senha: o navegador ofereceria guardar.
 */
const CodeInput = forwardRef(function CodeInput({ value, onChange, error, done, busy, length = 6, secret = false }, ref) {
  return (
    <div>
      <div className={`${styles.root} ${error ? styles.error : ""} ${done ? styles.done : ""}`} style={length === 6 ? undefined : { gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}>
        <input ref={ref} className={styles.input} value={value} inputMode="numeric" autoComplete={secret ? "off" : "one-time-code"} maxLength={length}
          aria-label={`Código de ${length} números`} aria-invalid={!!error} aria-describedby="codigo-nota" readOnly={busy}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))} />
        {Array.from({ length }, (_, i) => (
          <span key={i} aria-hidden="true" style={{ "--d": `${i * 45}ms` }}
            className={`${styles.cell} ${value[i] ? styles.filled : ""} ${i === Math.min(value.length, length - 1) ? styles.current : ""}`}>
            {value[i] && <span key={secret ? i : value[i]} className={`${styles.digit} ${secret ? styles.hidden : ""}`}>{secret ? "" : value[i]}</span>}
          </span>
        ))}
      </div>
      <p id="codigo-nota" className={styles.note} role={error ? "alert" : undefined}>{error}</p>
    </div>
  );
});
export default CodeInput;
