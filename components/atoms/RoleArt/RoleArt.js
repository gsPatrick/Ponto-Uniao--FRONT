import siteRoles, { GRID, NEUTRAL } from "@/components/site/SiteRoles/roles";
import styles from "./RoleArt.module.css";

/** O desenho da função em 25 pontos. Ao trocar de função, os mesmos pontos se rearrumam. */
export default function RoleArt({ role, className = "" }) {
  const { points } = siteRoles.find((r) => r.id === role) ?? NEUTRAL; // função criada no painel ainda não tem desenho
  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} className={`${styles.art} ${className}`} aria-hidden="true" focusable="false">
      {points.map(([x, y], i) => <circle key={i} r="0.42" style={{ transform: `translate(${x + 0.5}px, ${y + 0.5}px)`, "--i": i }} />)}
    </svg>
  );
}
