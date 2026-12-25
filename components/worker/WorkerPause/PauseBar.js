import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import useSettings from "@/hooks/useSettings";
import { pauseOf, when } from "@/services/missions";
import styles from "./WorkerPause.module.css";

/** Faixa que avisa da suspensão, ou da conta em verificação, nas telas de missões. Some sozinha quando termina. */
export default function PauseBar({ data }) {
  const [{ verificacao }] = useSettings();
  const pause = pauseOf(data);
  if (verificacao) return (
    <Link href="/autonomo/configuracoes?topico=ajuda" className={styles.bar}>
      <BrandMark state="loading" />
      <span><strong>Sua conta está em verificação</strong>Por enquanto não dá para reservar. Falar com o suporte</span>
      <Icon name="next" />
    </Link>
  );
  if (!pause) return null;
  return (
    <Link href="/autonomo/pausa" className={styles.bar}>
      <BrandMark state="empty" />
      <span><strong>Suas reservas estão suspensas</strong>{pause.appeal ? "Justificativa em análise." : pause.denied ? `Justificativa não aceita. Voltam em ${when(pause)}.` : `Voltam em ${when(pause)}.`} Ver motivo</span>
      <Icon name="next" />
    </Link>
  );
}
