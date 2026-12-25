"use client";
import { useId } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./TextField.module.css";

/** state: idle | busy | error | ok. A mensagem de erro diz como corrigir. tight: não reserva a linha da dica vazia, para formulários longos. */
export default function TextField({ label, hint, error, state = "idle", action, tight, id: fixed, ...rest }) {
  const made = useId();
  const id = fixed || made; // fixo onde o aparelho guarda a senha: ele reconhece o campo pelo id
  const note = state === "error" ? error : hint;
  return (
    <div className={`${styles.root} ${styles[state]} ${tight ? styles.tight : ""}`}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      <span className={styles.box}>
        <input id={id} className={styles.input} aria-invalid={state === "error"} aria-describedby={`${id}-n`} {...rest} />
        {state === "busy" && <span className={styles.busy}><BrandMark state="loading" /></span>}
        {action || <span className={styles.mark} aria-hidden="true"><Icon name="check" size={18} /></span>}
      </span>
      <span id={`${id}-n`} className={styles.note} role={state === "error" ? "alert" : undefined}>{note}</span>
    </div>
  );
}
