"use client";
import { useCallback, useSyncExternalStore } from "react";

/** true enquanto a tela atende à consulta. */
export default function useMedia(query) {
  const sub = useCallback((fn) => { const m = window.matchMedia(query); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); }, [query]);
  return useSyncExternalStore(sub, () => window.matchMedia(query).matches, () => false);
}
