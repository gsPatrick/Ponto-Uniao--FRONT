"use client";
import { useEffect, useRef } from "react";

/**
 * Para uma fila que rola de lado no celular: traz o escolhido para o meio e diz, em data-antes e data-depois, de que lado há mais.
 * now: o escolhido. Onde a fila cabe inteira, nada acontece.
 */
export default function useRow(now) {
  const ref = useRef(null), first = useRef(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => { el.toggleAttribute("data-antes", el.scrollLeft > 4); el.toggleAttribute("data-depois", el.scrollWidth - el.clientWidth - el.scrollLeft > 4); };
    look(); el.addEventListener("scroll", look, { passive: true });
    const size = new ResizeObserver(look); size.observe(el);
    return () => { el.removeEventListener("scroll", look); size.disconnect(); };
  });
  useEffect(() => {
    const el = ref.current, on = el?.querySelector('[aria-pressed="true"], [aria-current]');
    if (on && el.scrollWidth > el.clientWidth) {
      const a = el.getBoundingClientRect(), b = on.getBoundingClientRect(), calm = first.current || document.documentElement.dataset.movimento === "menos" || matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: el.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: calm ? "auto" : "smooth" });
    }
    first.current = false;
  }, [now]);
  return ref;
}
