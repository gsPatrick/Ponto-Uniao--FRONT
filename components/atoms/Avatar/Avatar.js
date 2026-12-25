import styles from "./Avatar.module.css";

const initials = (name) => name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Foto da pessoa ou as iniciais. O tamanho vem do font-size (1em = diâmetro). */
export default function Avatar({ name, src, className = "" }) {
  return (
    <span className={`${styles.avatar} ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img key={src.length} src={src} alt="" draggable={false} /> : <span data-initials={initials(name)} />}
    </span>
  );
}
