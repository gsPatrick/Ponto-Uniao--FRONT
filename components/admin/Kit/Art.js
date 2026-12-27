"use client";
/** O desenho da página, em 25 pontos. Ao trocar de aba, os mesmos pontos se rearrumam. id: um de lib/admin/arts.js; sem id, o da página. */
import { usePathname } from "next/navigation";
import { GRID } from "@/components/site/SiteRoles/roles";
import { artOf, pageArt } from "@/lib/admin/arts";
import styles from "./Art.module.css";

export default function Art({ id, className = "" }) {
  const path = usePathname();
  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} className={`${styles.art} ${className}`} aria-hidden="true" focusable="false">
      {artOf(id || pageArt(path)).map(([x, y], i) => <circle key={i} r="0.42" style={{ transform: `translate(${x + 0.5}px, ${y + 0.5}px)`, "--i": i }} />)}
    </svg>
  );
}
