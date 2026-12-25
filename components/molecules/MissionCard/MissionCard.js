import Icon from "@/components/atoms/Icon/Icon";
import { brl } from "@/lib/themes";
import styles from "./MissionCard.module.css";

export default function MissionCard({ mission, status, onClick }) {
  return (
    <button type="button" className={`${styles.card} ${status ? styles.taken : ""}`} onClick={onClick}>
      <span className={styles.top}>
        <span className={styles.role}>{mission.role}</span>
        <span className={styles.pay}>{brl(mission.pay)}</span>
      </span>
      <span className={styles.meta}>{mission.place}</span>
      <span className={styles.meta}><Icon name="clock" size={16} />{mission.when}</span>
      {mission.distance && <span className={styles.meta}><Icon name="pin" size={16} />{mission.distance}</span>}
      {mission.note && !status && <span className={styles.note}>{mission.note}</span>}
      {status && <span className={styles.status}>{status}</span>}
    </button>
  );
}
