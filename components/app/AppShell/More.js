"use client";
/** "Mais", no celular: o menu inteiro em grupos, com quantos esperam em cada lugar. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import styles from "./More.module.css";

export default function More({ items, active, counts, most, onClose }) {
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <Sheet title="Menu" onClose={onClose}>{(close) => groups.map((g) => (
      <section key={g} className={styles.group}>{g && <h3>{g}</h3>}
        <ul>{items.filter((i) => i.group === g).map((i) => (
          <li key={i.href}><Link href={i.href} data-guia={i.href} aria-current={i === active ? "page" : undefined} onClick={() => i === active && close()}><Icon name={i.icon} size={24} /><span>{i.name}</span>{counts[i.href] > 0 && <b><span className="sr-only">, </span>{most(counts[i.href])}<span className="sr-only"> esperando você</span></b>}</Link></li>
        ))}</ul>
      </section>
    ))}</Sheet>
  );
}
