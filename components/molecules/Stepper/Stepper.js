"use client";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Stepper.module.css";

/** Menos e mais. O número novo cai no lugar do antigo. */
export default function Stepper({ label, value, text, min, max, onChange, less, more }) {
  return (
    <div className={styles.root}>
      <span className={styles.label}>{label}</span>
      <div className={styles.box}>
        <button type="button" aria-label={less} disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" /></button>
        <output className={styles.value}><span key={text}>{text}</span></output>
        <button type="button" aria-label={more} disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
      </div>
    </div>
  );
}
