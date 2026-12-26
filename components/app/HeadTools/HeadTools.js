import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./HeadTools.module.css";

/** Sino com contador e a foto que leva aos dados. */
export default function HeadTools({ fresh, onNews, href, label, name, photo }) {
  return (
    <div className={styles.tools}>
      <button type="button" className={styles.bell} aria-label={fresh ? `Avisos, ${fresh} ${fresh === 1 ? "novo" : "novos"}` : "Avisos"} onClick={onNews}>
        <Icon name="bell" size={26} />{fresh > 0 && <span key={fresh}>{fresh > 99 ? "99+" : fresh}</span>}
      </button>
      <Link href={href} className={styles.me} aria-label={label}><Avatar name={name} src={photo} /></Link>
    </div>
  );
}
