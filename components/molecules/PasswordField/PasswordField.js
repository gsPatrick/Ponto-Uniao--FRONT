"use client";
import { useState } from "react";
import TextField from "@/components/molecules/TextField/TextField";
import { PASSWORD_MIN } from "@/lib/validate";
import styles from "./PasswordField.module.css";

/** meter mostra um ponto por caractere até o mínimo. */
export default function PasswordField({ meter = false, value, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <TextField {...rest} value={value} type={show ? "text" : "password"} action={
        <button type="button" className={`${styles.eye} ${show ? styles.open : ""}`} aria-pressed={show} aria-label="Mostrar senha" onClick={() => setShow(!show)}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path className={styles.lid} d="M3 12c4.5-7 13.5-7 18 0" />
            <path d="M3 12c4.5 7 13.5 7 18 0" />
            <circle className={styles.pupil} cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
          </svg>
        </button>
      } />
      {meter && (
        <span className={styles.meter} aria-hidden="true">
          {Array.from({ length: PASSWORD_MIN }, (_, i) => <i key={i} className={i < value.length ? styles.on : ""} />)}
        </span>
      )}
    </div>
  );
}
