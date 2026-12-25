import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import { shortDate } from "@/lib/missions";
import { pauseOf } from "@/services/missions";
import styles from "./WorkerPause.module.css";

/** Faixa que avisa da suspensão nas telas de vagas. Some sozinha quando ela termina. */
export default function PauseBar({ data }) {
  const pause = pauseOf(data);
  if (!pause) return null;
  return (
    <Link href="/autonomo/pausa" className={styles.bar}>
      <BrandMark state="empty" />
      <span><strong>Suas reservas estão suspensas</strong>{pause.appeal ? "Justificativa em análise." : pause.denied ? `Justificativa não aceita. Voltam em ${shortDate(pause.until)}.` : `Voltam em ${shortDate(pause.until)}.`} Ver motivo</span>
      <Icon name="next" />
    </Link>
  );
}
