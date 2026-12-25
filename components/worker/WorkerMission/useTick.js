"use client";
import { useEffect, useState } from "react";

const EVERY = 15000;
/** Redesenha de tempo em tempo: os prazos abrem e fecham com a tela parada. */
export default function useTick() {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), EVERY);
    return () => clearInterval(t);
  }, []);
}
