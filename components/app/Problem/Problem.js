"use client";
/**
 * Problem: a ação não deu certo. Fica junto do botão que a pessoa tocou, diz o que houve e a saída.
 * onRetry aparece quando repetir pode resolver. Quando a situação mudou, onRefresh (ou recarregar a tela) mostra como ficou.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Problem.module.css";

export default function Problem({ problem, onRetry, onRefresh, children }) {
  const ref = useRef(null);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!problem) return;
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const end = Date.now() + problem.wait;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    if (!problem.wait) return;
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [problem]);
  if (!problem || problem.next === "entrar") return null; // a sessão vencida tem a folha dela
  const { title, text, next } = problem;
  return (
    <div ref={ref} className={styles.root} role="alert">
      <BrandMark state="empty" />
      <div>
        <p className={styles.title}>{title}</p>
        <p>{text}</p>
        {children}
        {left > 0 ? <p className={styles.wait} aria-hidden="true">Tente de novo em {left} s</p> : next === "tentar" && onRetry && <button type="button" onClick={onRetry}>Tentar de novo</button>}
        {next === "atualizar" && <button type="button" onClick={onRefresh || (() => window.location.reload())}>Ver como ficou</button>}
        {next?.href && <Link href={next.href}>{next.name}</Link>}
      </div>
    </div>
  );
}
