"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Diz se a seção já apareceu na tela. Começa em true, então sem JavaScript o
 * conteúdo fica visível; só espera quem está abaixo da dobra ao abrir.
 * threshold: quanto do elemento precisa estar à vista (0 a 1).
 */
export default function useReveal(margin = "0px 0px -22% 0px", threshold = 0) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setSeen(false);
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { rootMargin: margin, threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [margin, threshold]);
  return [ref, seen];
}
