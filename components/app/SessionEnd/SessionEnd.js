"use client";
/** A sessão venceu no meio do uso. Só sai daqui entrando de novo; a tela em que a pessoa estava volta depois. */
import { useEffect, useRef } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { closeSession, route } from "@/lib/apps";
import { setTrouble } from "@/services/trouble";
import styles from "./SessionEnd.module.css";

export const BACK = "ponto.volta"; // para onde ir depois de entrar

export default function SessionEnd({ area }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, []);
  const enter = () => {
    try { sessionStorage.setItem(BACK, window.location.pathname + window.location.search); } catch {}
    setTrouble("");
    closeSession(area);
    window.location.href = route("/entrar?etapa=entrar");
  };
  return (
    <dialog ref={ref} className={styles.root} aria-labelledby="sessao-t" onCancel={(e) => e.preventDefault()}>
      <BrandMark state="empty" />
      <h2 id="sessao-t">Entre de novo</h2>
      <p>Por segurança, sua sessão terminou. Depois de entrar, você volta para esta tela.</p>
      <Button full onClick={enter}>Entrar</Button>
    </dialog>
  );
}
