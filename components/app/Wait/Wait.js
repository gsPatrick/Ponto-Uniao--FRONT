import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Wait.module.css";

/**
 * Espera de uma tela inteira. Resposta rápida não mostra nada; só depois de
 * um segundo a marca aparece. Esqueleto só entra em bloco cujo formato final
 * já se conhece, desenhado igual a ele.
 */
export default function Wait() {
  return <div className={styles.root}><BrandMark state="loading" title="Carregando" /></div>;
}
