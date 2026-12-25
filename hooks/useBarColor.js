"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const CLEAR = /^(transparent|rgba\(.*, 0\))$/;

/** A barra do alto do celular (hora e bateria) acompanha a cor do que está no topo da tela. */
export default function useBarColor() {
  const path = usePathname();
  useEffect(() => {
    let timers = [];
    const paint = () => {
      if (document.querySelector("dialog[open]")) return;
      let el = document.elementFromPoint(window.innerWidth / 2, 2);
      const unseen = (s) => s.display === "contents" || CLEAR.test(s.backgroundColor);
      while (el && unseen(getComputedStyle(el))) el = el.parentElement;
      if (el) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", getComputedStyle(el).backgroundColor));
    };
    // As trocas de cor são animadas: lê no começo, no meio e no fim.
    const soon = () => { timers.forEach(clearTimeout); timers = [40, 480, 1100].map((ms) => setTimeout(paint, ms)); };
    const ended = (e) => { if (e.propertyName === "background-color" && e.target.offsetWidth >= window.innerWidth * 0.9) paint(); };
    soon();
    const watch = new MutationObserver(soon);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-chegada", "data-painel", "data-contraste"] });
    document.addEventListener("transitionend", ended);
    return () => { timers.forEach(clearTimeout); watch.disconnect(); document.removeEventListener("transitionend", ended); };
  }, [path]);
}
