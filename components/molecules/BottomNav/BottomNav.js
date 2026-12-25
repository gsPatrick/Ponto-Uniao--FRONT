"use client";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./BottomNav.module.css";

const ITEMS = [
  { id: "inicio", name: "Início", icon: "home" },
  { id: "missoes", name: "Missões", icon: "list" },
  { id: "ganhos", name: "Ganhos", icon: "wallet" },
  { id: "perfil", name: "Perfil", icon: "user" },
];

/** O ponto pula para o item tocado. O nome nunca some. */
export default function BottomNav({ value, onChange }) {
  const i = ITEMS.findIndex((it) => it.id === value);
  return (
    <nav className={styles.root} aria-label="Menu do app" style={{ "--i": i }}>
      <span className={styles.runner} aria-hidden="true"><span key={value} className={styles.dot} /></span>
      {ITEMS.map((it) => (
        <button key={it.id} type="button" aria-current={it.id === value ? "page" : undefined}
          className={`${styles.item} ${it.id === value ? styles.active : ""}`} onClick={() => onChange(it.id)}>
          <Icon name={it.icon} size={22} />{it.name}
        </button>
      ))}
    </nav>
  );
}
