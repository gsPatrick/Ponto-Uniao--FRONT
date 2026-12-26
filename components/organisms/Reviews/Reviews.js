"use client";
/** Avaliações recebidas: a linha com foto e a folha com todas, filtros e páginas. */
import { useRef, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Stars from "@/components/atoms/Stars/Stars";
import Pagination from "@/components/molecules/Pagination/Pagination";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Empty } from "@/components/app/Page/Page";
import { average } from "@/lib/company";
import { count, dayShort, role } from "@/lib/missions";
import styles from "./Reviews.module.css";

const PAGE = 10;
const SHOW = [{ id: "todas", name: "Todas" }, { id: "5", name: "5 estrelas" }, { id: "4", name: "4 estrelas" }, { id: "3", name: "Até 3" }];
const MATCH = { todas: () => true, 5: (r) => r.stars === 5, 4: (r) => r.stars === 4, 3: (r) => r.stars <= 3 };

/** r: { id, name, photo, role, date, stars, text }; extra(r) desenha uma ação. */
export function ReviewList({ list, extra, listRef }) {
  return (
    <ul ref={listRef} tabIndex={listRef ? -1 : undefined} className={styles.list}>
      {list.map((r, i) => (
        <li key={r.id} style={{ "--i": Math.min(i, 6) }}>
          <Avatar name={r.name} src={r.photo} className={styles.face} />
          <div>
            <p className={styles.top}><strong>{r.name}</strong><Stars n={r.stars} /></p>
            <p className={styles.meta}>{role(r.role).name}, {dayShort(r.date)}</p>
            <p className={r.text ? styles.text : styles.meta}>{r.text || "Sem comentário."}</p>
            {extra?.(r)}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Distribution({ list }) {
  return (
    <div className={styles.score}>
      <p><strong>{average(list)}</strong><span>{count(list.length, "avaliação", "avaliações")}</span></p>
      <ul style={{ "--q": `${Math.max(2, list.length.toLocaleString("pt-BR").length)}ch` }}>{[5, 4, 3, 2, 1].map((s) => { const q = list.filter((r) => r.stars === s).length; return <li key={s} style={{ "--v": q / Math.max(1, list.length) }}><span>{s}<span className="sr-only">{s === 1 ? " estrela" : " estrelas"}</span></span><i aria-hidden="true" /><b>{q.toLocaleString("pt-BR")}</b></li>; })}</ul>
    </div>
  );
}

export function ReviewsSheet({ title, list, extra, onClose }) {
  const [show, setShow] = useState("todas");
  const [page, setPage] = useState(1);
  const top = useRef(null);
  const found = list.filter(MATCH[show]);
  const turn = (n) => { setPage(n); requestAnimationFrame(() => { top.current.focus({ preventScroll: true }); top.current.scrollIntoView({ block: "start" }); }); };
  return (
    <Sheet title={title} onClose={onClose}>
      <Distribution list={list} />
      <Segmented label="Quais avaliações" options={SHOW} value={show} onChange={(v) => { setShow(v); setPage(1); }} />
      {found.length ? <ReviewList key={`${show}${page}`} listRef={top} list={found.slice((page - 1) * PAGE, page * PAGE)} extra={extra} /> : <Empty>Nenhuma avaliação assim.</Empty>}
      <Pagination label="Páginas de avaliações" page={page} size={PAGE} total={found.length} onPage={turn} />
    </Sheet>
  );
}
