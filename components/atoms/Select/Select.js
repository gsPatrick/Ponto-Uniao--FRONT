import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Select.module.css";

/** Escolha em lista, para quando há opções demais para mostrar todas. options: [[id, nome]] */
export default function Select({ label, options, value, onChange }) {
  return (
    <label className={styles.pick}><span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      <Icon name="down" /></label>
  );
}
