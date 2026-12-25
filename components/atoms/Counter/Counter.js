"use client";
import { useEffect, useRef, useState } from "react";
import { brl } from "@/lib/themes";
import useReducedMotion from "@/hooks/useReducedMotion";

/** Valor em reais que corre até o novo número quando muda. */
export default function Counter({ value, duration = 900 }) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  const reduced = useReducedMotion();

  useEffect(() => {
    const from = current.current;
    if (from === value) return;
    if (reduced) { current.current = value; setShown(value); return; }
    const start = performance.now();
    let id;
    const tick = (now) => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      current.current = from + (value - from) * (1 - Math.pow(1 - t, 4));
      if (t === 1) current.current = value;
      setShown(current.current);
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [value, duration, reduced]);

  return (
    <span style={{ fontVariantNumeric: "tabular-nums" }}>
      <span aria-hidden="true">{brl(shown)}</span>
      <span className="sr-only">{brl(value)}</span>
    </span>
  );
}
