import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { extrasText, fullTime } from "@/components/worker/WorkerMission/say";
import { dayShort, km, pay, role, startsIn } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./MissionTile.module.css";

/** Missão na lista. place e children trocam o endereço e a última linha (a empresa mostra a unidade e os lugares). note é um aviso curto; status aparece nas que são da pessoa; value, quando o valor final difere do combinado. */
export default function MissionTile({ mission: m, me, note, status, active, saved, value, place, children, onOpen, onSave }) {
  const { name } = role(m.role);
  const extras = !children && extrasText(m);
  const soon = !children && !m.canceled && startsIn(m);
  const where = place ?? [m.place, m.unit].filter(Boolean).join(", ");
  return (
    <div className={`${styles.tile} ${active ? styles.active : ""}`}>
      <button type="button" className={styles.main} aria-current={active ? "true" : undefined} onClick={onOpen}>
        <span className={styles.art}><RoleArt role={m.role} /></span>
        <span className={styles.text}>
          <strong>{name}</strong>
          <span title={where}>{where}</span>
          <span><Icon name="clock" size={16} /><span>{dayShort(m.date)}, {fullTime(m, me)}</span></span>
          {soon && <span className={styles.soon}><span>Começa em {soon}</span></span>}
          {children || (m.km != null && <span><Icon name="pin" size={16} />{km(m.km)}</span>)}
          {extras && <span><Icon name="gift" size={16} /><span>{extras}</span></span>}
        </span>
        <span className={styles.foot}><span className={styles.pay}>{brl(value ?? pay(m))}</span>{(status || note) && <span className={`${styles.note} ${status ? styles.status : ""}`}>{status || note}</span>}</span>
      </button>
      {onSave && <button type="button" className={styles.save} aria-pressed={saved} aria-label={`${saved ? "Tirar dos salvos" : "Salvar"}, ${name}, ${dayShort(m.date)}`} onClick={onSave}><Icon key={String(saved)} name="save" size={22} /></button>}
    </div>
  );
}
