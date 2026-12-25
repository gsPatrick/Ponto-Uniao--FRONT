import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Vacancies.module.css";

/** Cada U é um lugar; o ponto cai nele quando alguém aceita. */
export default function Vacancies({ total, filled }) {
  return (
    <div className={styles.root} role="img" aria-label={`${filled} de ${total} lugares preenchidos`}>
      {Array.from({ length: total }, (_, i) => (
        <BrandMark key={`${i}-${i < filled}`} state={i < filled ? "join" : "empty"} className={i < filled ? styles.on : styles.off} />
      ))}
    </div>
  );
}
