import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./Bar.module.css";

/** Faixa no alto da área: algo que a pessoa precisa saber em qualquer tela. Com onClick, age ali mesmo. Sem nada, só informa. */
export default function Bar({ href, onClick, title, children }) {
  const Tag = href ? Link : onClick ? "button" : "p";
  return (
    <Tag className={styles.bar} {...(href && { href })} {...(onClick && { type: "button", onClick })}>
      <BrandMark state="empty" /><span><strong>{title}</strong>{children}</span>{(href || onClick) && <Icon name="next" />}
    </Tag>
  );
}
