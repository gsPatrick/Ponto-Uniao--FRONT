"use client";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Pagination.module.css";

/** Primeira, última e vizinhas; o que pula vira reticências. */
const pick = (page, last) => [...new Set([1, page - 1, page, page + 1, last])].filter((n) => n >= 1 && n <= last)
  .flatMap((n, i, all) => (i && n - all[i - 1] > 1 ? [`gap${n}`, n] : [n]));

/** Só aparece quando há mais itens que `size`. */
export default function Pagination({ label, page, size, total, onPage }) {
  const last = Math.ceil(total / size);
  if (last < 2) return null;
  return (
    <nav className={styles.root} aria-label={label}>
      <p aria-live="polite">{size === 1 ? `Página ${page}` : `${(page - 1) * size + 1} a ${Math.min(total, page * size)}`} de {total}</p>
      <div>
        <button type="button" aria-label="Página anterior" disabled={page === 1} onClick={() => onPage(page - 1)}><Icon name="back" /></button>
        {pick(page, last).map((n) => (typeof n === "string" ? <span key={n} aria-hidden="true">…</span> : (
          <button key={n} type="button" aria-label={`Página ${n}`} aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)}>{n}</button>
        )))}
        <button type="button" aria-label="Próxima página" disabled={page === last} onClick={() => onPage(page + 1)}><Icon name="arrow" /></button>
      </div>
    </nav>
  );
}
