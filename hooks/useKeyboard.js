"use client";
import { useEffect } from "react";

const TEXT = "textarea, input:not([type=checkbox], [type=radio], [type=file], [type=range], [type=hidden], [type=button], [type=submit])";
const OPEN = 120; // menos que isso é a barra do navegador, não o teclado

/**
 * Teclado do celular.
 *   html[data-teclado]  aberto. Menu de baixo sai, marca encolhe, folhas sobem.
 *   --teclado           quanto ele cobre da página. No Android é 0, porque a
 *                       página já encolhe (interactiveWidget); no iPhone ele cobre.
 * Também leva o campo para a parte visível e dá sentido à tecla de confirmar:
 * "próximo" pula para o campo seguinte, "ir" envia, "buscar" recolhe o teclado.
 */
export default function useKeyboard() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view || !window.matchMedia("(pointer: coarse)").matches) return;
    const root = document.documentElement;
    let width = window.innerWidth;
    let tall = window.innerHeight;
    let timer;

    const reveal = () => {
      const el = document.activeElement;
      if (!el?.matches(TEXT)) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (top < 72 || bottom > view.height + view.offsetTop - 84) el.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const measure = () => {
      if (window.innerWidth !== width) { width = window.innerWidth; tall = window.innerHeight; }
      tall = Math.max(tall, window.innerHeight);
      if (view.scale > 1.05) return;
      const over = Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop));
      const open = !!document.activeElement?.matches(TEXT) && (window.innerHeight - view.height > OPEN || tall - window.innerHeight > OPEN);
      root.style.setProperty("--teclado", `${open ? over : 0}px`);
      if (open === "teclado" in root.dataset) return;
      if (open) root.dataset.teclado = ""; else delete root.dataset.teclado;
      clearTimeout(timer);
      if (open) timer = setTimeout(reveal, 260); // depois de a tela se acomodar
    };

    const after = (el) => {
      const group = el.closest("form, dialog");
      if (!group || el.matches("textarea")) return null;
      const all = [...group.querySelectorAll(TEXT)].filter((f) => !f.readOnly && !f.disabled && f.offsetParent);
      return all[all.indexOf(el) + 1] || null;
    };
    const focus = (e) => {
      const el = e.target;
      if (!el.matches?.(TEXT)) return;
      if (!el.matches("textarea")) el.enterKeyHint = el.type === "search" ? "search" : after(el) ? "next" : el.form ? "go" : "done";
      clearTimeout(timer);
      timer = setTimeout(() => { measure(); reveal(); }, 320);
    };
    const key = (e) => {
      const el = e.target;
      if (e.key !== "Enter" || e.isComposing || !el.matches?.(TEXT) || el.matches("textarea")) return;
      if (el.enterKeyHint === "next") { const to = after(el); if (to) { e.preventDefault(); to.focus(); } } else if (el.enterKeyHint !== "go") el.blur();
    };
    const blur = () => setTimeout(measure, 60);

    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("keydown", key);
      delete root.dataset.teclado;
    };
  }, []);
}
