import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Search.module.css";

/** inside: a busca fica dentro de um cartão, que tem a mesma cor do campo. */
export default function Search({ label, value, onChange, inside }) {
  return (
    <label className={`${styles.search} ${inside ? styles.inside : ""}`}><Icon name="search" /><span className="sr-only">{label}</span>
      <input type="search" placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></label>
  );
}
/** Busca sem acento; todas as palavras precisam aparecer. */
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const has = (text, query) => { const t = plain(text); return plain(query).split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };
