"use client";
import { useCallback, useEffect, useState } from "react";

/** Escolhas salvas no aparelho. Viram data-* no html, e o CSS faz o resto. */
export const DEFAULTS = { menu: "aberto", barra: "fixo", texto: "normal", contraste: "normal", movimento: "normal", negrito: "normal", leitura: "normal", foco: "normal", semana: "domingo" };

export default function usePrefs() {
  const [prefs, setPrefs] = useState(DEFAULTS);
  useEffect(() => {
    // O script do layout já aplicou o que estava salvo.
    const { dataset } = document.documentElement;
    setPrefs(Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, dataset[k] || v])));
  }, []);
  const save = useCallback((key, id) => {
    document.documentElement.dataset[key] = id;
    try { localStorage.setItem(key, id); } catch {}
    setPrefs((p) => ({ ...p, [key]: id }));
  }, []);
  return [prefs, save];
}
