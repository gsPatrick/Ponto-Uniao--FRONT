import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { THEMES } from "@/lib/themes";
import styles from "./DsHeader.module.css";

export default function DsHeader({ theme, onTheme }) {
  return (
    <header className={styles.header}>
      <a href="#topo" className={styles.brand}>
        <BrandMark key={theme} state="join" />
        <span className={styles.name}>ponto união</span>
      </a>
      <div className={styles.picker}>
        <Segmented label="Modo" options={THEMES} value={theme} onChange={onTheme} />
      </div>
    </header>
  );
}
