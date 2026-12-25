"use client";
import { useEffect, useSyncExternalStore } from "react";
import useOnline from "@/hooks/useOnline";
import { notify } from "@/lib/notify";
import { flush, getQueue, noQueue, subscribe } from "@/lib/outbox";
import styles from "./Offline.module.css";

const RETRY = 30000;
/** Aviso fixo enquanto faltar internet, com o que está esperando. Voltou a conexão, a fila sai sozinha. */
export default function Offline() {
  const online = useOnline();
  const n = useSyncExternalStore(subscribe, getQueue, noQueue).length;
  useEffect(() => {
    if (!online || !n) return;
    const go = async () => { const sent = await flush(); if (sent) notify(`Internet de volta. ${sent === 1 ? "1 ação enviada" : `${sent} ações enviadas`}.`); };
    const t = setTimeout(go, 800); // a conexão oscila logo que volta
    const again = setInterval(go, RETRY);
    return () => { clearTimeout(t); clearInterval(again); };
  }, [online, n]);
  return <div className={styles.root} role="status">{!online && <p>{n ? `Sem internet. ${n === 1 ? "1 ação espera" : `${n} ações esperam`}.` : "Você está sem internet."}</p>}</div>;
}
