import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Button.module.css";

/** status: idle | loading | done. A largura não muda entre estados. Com href, vira link; as={Link} navega sem recarregar. */
export default function Button({
  children, variant = "primary", status = "idle", doneLabel = "Pronto", full = false, as, className = "", ...rest
}) {
  const busy = status !== "idle";
  const Tag = as || (rest.href ? "a" : "button");
  return (
    <Tag
      type={rest.href ? undefined : "button"}
      className={`${styles.button} ${styles[variant]} ${full ? styles.full : ""} ${className}`}
      aria-disabled={busy || undefined}
      {...rest}
      onClick={busy ? undefined : rest.onClick}
    >
      <span className={`${styles.layer} ${busy ? styles.up : ""}`} aria-hidden={busy}>{children}</span>
      <span className={`${styles.layer} ${busy ? "" : styles.down}`} aria-hidden={!busy} aria-live="polite">
        {status === "loading" && <><BrandMark state="loading" /><span className="sr-only">Enviando</span></>}
        {status === "done" && <><BrandMark state="join" />{doneLabel}</>}
      </span>
    </Tag>
  );
}
