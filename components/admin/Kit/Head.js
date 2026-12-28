"use client";
/** O alto de toda página do admin: o que ela é, em uma frase, e as abas das páginas irmãs, tiradas de lib/admin/menu.js. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageHead } from "@/components/app/Page/Page";
import useFilas from "@/hooks/useFilas";
import useRow from "@/hooks/useRow";
import { siblings } from "@/lib/admin/menu";
import styles from "./Head.module.css";

export default function Head({ title, text, children }) {
  const path = usePathname(), pages = siblings(path, useFilas()), row = useRow(path);
  return (
    <>
      {pages.length > 0 && <nav ref={row} className={styles.pages} aria-label="Páginas deste assunto">{pages.map((p) => <Link key={p.href} href={p.href} data-guia={`aba:${p.href}`} aria-current={p.on ? "page" : undefined}>{p.name}{p.n > 0 && <b><span className="sr-only">, </span>{p.n.toLocaleString("pt-BR")}<span className="sr-only"> esperando</span></b>}</Link>)}</nav>}
      <PageHead title={title} text={text}>{children}</PageHead>
    </>
  );
}
