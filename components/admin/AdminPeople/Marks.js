"use client";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import styles from "./People.module.css";

/** Escolher um ou mais, com caixa: a pessoa vê o que está marcado. options: [[id, nome]] */
export default function Marks({ title, options, value, onChange }) {
  return <fieldset className={`${styles.pick} ${styles.marks}`}><legend>{title}</legend>{options.map(([id, name]) => <Checkbox key={id} checked={value.includes(id)} onChange={(on) => onChange(on ? [...value, id] : value.filter((x) => x !== id))}>{name}</Checkbox>)}</fieldset>;
}
