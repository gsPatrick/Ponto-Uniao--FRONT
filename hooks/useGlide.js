"use client";
import { useLayoutEffect, useRef } from "react";
import useReducedMotion from "@/hooks/useReducedMotion";

/** Os itens de uma lista deslizam até o novo lugar quando a ordem muda. Cada item precisa de data-id. */
export default function useGlide() {
  const list = useRef(null);
  const last = useRef({ at: new Map() });
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const el = list.current;
    const now = { el, width: el?.offsetWidth, at: new Map() };
    for (const item of el?.children || []) {
      const [x, y] = [item.offsetLeft, item.offsetTop];
      now.at.set(item.dataset.id, [x, y]);
      // Outra lista ou outra largura: as posições antigas não servem.
      const old = last.current.el === el && last.current.width === now.width && last.current.at.get(item.dataset.id);
      if (!old || reduced || (old[0] === x && old[1] === y)) continue;
      item.animate([{ transform: `translate(${old[0] - x}px, ${old[1] - y}px)` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
    }
    last.current = now;
  });
  return list;
}
