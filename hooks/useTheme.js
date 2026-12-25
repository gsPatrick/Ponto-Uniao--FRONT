"use client";
import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { THEMES } from "@/lib/themes";

const valid = (id) => THEMES.some((t) => t.id === id);

const saved = () => { try { return localStorage.getItem("tema"); } catch { return null; } };
const system = () => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "tarde" : "encontro");

/**
 * Modo ativo. Encontro é o padrão; a escolha da pessoa fica salva no aparelho.
 * Devolve [modo na tela, trocar, escolha]. A escolha "auto" segue o aparelho.
 */
export default function useTheme() {
  const [theme, setTheme] = useState(THEMES[0].id);
  const [choice, setChoice] = useState(THEMES[0].id);

  useEffect(() => {
    // O script do layout já aplicou o modo salvo; aqui o React só acompanha.
    const id = document.documentElement.dataset.theme;
    if (valid(id)) setTheme(id);
    setChoice(saved() === "auto" ? "auto" : id);
  }, []);

  const change = useCallback((next, event) => {
    const id = next === "auto" ? system() : next;
    setChoice(next);
    try { localStorage.setItem("tema", next); } catch {}
    if (id === document.documentElement.dataset.theme) return;
    const apply = () => {
      document.documentElement.dataset.theme = id;
      flushSync(() => setTheme(id));
      const url = new URL(window.location.href);
      if (url.searchParams.has("tema")) {
        url.searchParams.delete("tema");
        window.history.replaceState(window.history.state, "", url);
      }
    };
    const reduced = document.documentElement.dataset.movimento === "menos" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) return apply();

    const box = event?.currentTarget?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
    const y = box ? box.top + box.height / 2 : 0;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.16, 1, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
  }, []);

  // No automático, acompanha o aparelho enquanto a tela está aberta.
  useEffect(() => {
    if (choice !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => change("auto");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [choice, change]);

  return [theme, change, choice];
}
