"use client";
/**
 * Paged: mostra uma lista em páginas. Com poucos itens, nada muda na tela.
 * `more` serve para explorar (vagas): a lista cresce em vez de trocar de página.
 * children(fatia, página) desenha a lista; quando `reset` muda, volta à primeira.
 */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Pagination from "@/components/molecules/Pagination/Pagination";
import styles from "./Paged.module.css";

export default function Paged({ items, size = 12, label, reset = "", onTurn, more = false, className = "", children }) {
  const [at, setAt] = useState({ page: 1, reset });
  const root = useRef(null);
  const last = Math.max(1, Math.ceil(items.length / size));
  const page = at.reset === reset ? Math.min(at.page, last) : 1;
  const cut = (n) => items.slice((n - 1) * size, n * size);
  const turn = (n) => {
    setAt({ page: n, reset });
    onTurn?.(cut(n));
    // Lista longa: volta ao começo dela. Se o começo já está à vista, a tela não se mexe.
    requestAnimationFrame(() => {
      const el = root.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    });
  };
  if (more) {
    const seen = Math.min(items.length, page * size);
    const grow = () => {
      setAt({ page: page + 1, reset });
      // O foco vai para o primeiro item novo, para quem usa teclado ou leitor de tela.
      requestAnimationFrame(() => requestAnimationFrame(() => root.current?.querySelectorAll("li")[seen]?.querySelector("button, a")?.focus({ preventScroll: true })));
    };
    return (
      <div ref={root} className={`${styles.root} ${className}`}>
        {children(items.slice(0, seen), 1)}
        {seen < items.length && <div className={styles.more}><p aria-live="polite">{seen} de {items.length}</p><Button variant="secondary" onClick={grow}>Mostrar mais {Math.min(size, items.length - seen)}</Button></div>}
      </div>
    );
  }
  return (
    <div ref={root} tabIndex={-1} className={`${styles.root} ${className}`}>
      {children(cut(page), page)}
      {last > 1 && <div className={styles.foot}><Pagination label={label} page={page} size={size} total={items.length} onPage={turn} /></div>}
    </div>
  );
}
