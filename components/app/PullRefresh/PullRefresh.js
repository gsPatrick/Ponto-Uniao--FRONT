"use client";
/** Puxar a tela para atualizar, só no aplicativo. O ponto desce com o dedo e, ao soltar, cai no U. */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { inApp } from "@/lib/apps";
import { buzz } from "@/lib/touch";
import styles from "./PullRefresh.module.css";

const REACH = 76;
const MAX = 104;
const SPIN = 900;

export default function PullRefresh() {
  const [y, setY] = useState(0);
  const [busy, setBusy] = useState(false);
  const pull = useRef(null);
  const router = useRouter();

  useEffect(() => {
    if (!inApp()) return;
    let timer;
    const start = (e) => {
      pull.current = null;
      if (e.touches.length > 1 || window.scrollY > 0 || document.querySelector("dialog[open]") || "teclado" in document.documentElement.dataset) return;
      pull.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, on: false };
    };
    const move = (e) => {
      const p = pull.current;
      if (!p) return;
      const dy = e.touches[0].clientY - p.y;
      if (!p.on) {
        // Só um gesto claro para baixo; arrastar de lado é de quem está embaixo do dedo.
        if (dy < -6 || Math.abs(e.touches[0].clientX - p.x) > Math.abs(dy) + 4) { pull.current = null; return; }
        if (dy < 12) return;
        if (window.scrollY > 0) { pull.current = null; return; }
        p.on = true;
      }
      const d = Math.min(MAX, Math.max(0, (dy - 12) * 0.5));
      if (d >= REACH && p.d < REACH) buzz();
      p.d = d;
      setY(d);
    };
    const end = () => {
      const p = pull.current;
      pull.current = null;
      if (!p?.on) return;
      if (p.d < REACH) return setY(0);
      setBusy(true);
      setY(REACH);
      window.dispatchEvent(new Event("procurar"));
      router.refresh();
      timer = setTimeout(() => { setBusy(false); setY(0); }, SPIN);
    };
    const opts = { passive: true };
    window.addEventListener("touchstart", start, opts);
    window.addEventListener("touchmove", move, opts);
    window.addEventListener("touchend", end, opts);
    window.addEventListener("touchcancel", end, opts);
    return () => { clearTimeout(timer); ["touchstart", "touchmove", "touchend", "touchcancel"].forEach((n, i) => window.removeEventListener(n, [start, move, end, end][i], opts)); };
  }, [router]);

  return (
    <div className={`${styles.root} ${pull.current?.on ? styles.held : ""}`} style={{ transform: `translate(-50%, ${y ? `${y - 60}px` : "calc(-80px - env(safe-area-inset-top))"})` }} role="status">
      <span aria-hidden="true"><BrandMark state={busy ? "loading" : y >= REACH ? "join" : "empty"} /></span>
      {busy && <span className="sr-only">Atualizando</span>}
    </div>
  );
}
