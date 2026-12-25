"use client";
/** Lista inteira com busca, para quando há mais opções do que cabe na tela. items: { id, name, text, art, tag }. children fica no fim da lista. */
import { useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import styles from "./PickSheet.module.css";

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function PickSheet({ title, search, items, value, onPick, onRemove, onClose, children }) {
  const [query, setQuery] = useState("");
  const words = plain(query).split(/\s+/).filter(Boolean);
  const found = items.filter((i) => { const t = plain(`${i.name} ${i.text || ""} ${i.tag || ""}`); return words.every((w) => t.includes(w)); });
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <>
          <label className={styles.search}><Icon name="search" /><span className="sr-only">{search}</span>
            <input type="search" placeholder={search} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <p className="sr-only" aria-live="polite">{found.length} de {items.length}</p>
          {found.length ? (
            <ul className={styles.list}>
              {found.map((i) => (
                <li key={i.id}>
                  <button type="button" aria-pressed={i.id === value} onClick={() => { onPick(i.id); close(); }}>{i.art}<span className={styles.name}><strong>{i.name}</strong>{i.text}{i.tag && <em>{i.tag}</em>}</span>{i.id === value && <Icon name="check" />}</button>
                  {onRemove && <button type="button" className={styles.drop} aria-label={`Apagar ${i.name}, ${i.text}`} onClick={() => onRemove(i.id)}><Icon name="close" size={18} /></button>}
                </li>
              ))}
            </ul>
          ) : <p className={styles.none}>{query.trim() ? `Nada com “${query.trim()}”.` : "Nada por aqui."}</p>}
          {children}
        </>
      )}
    </Sheet>
  );
}
