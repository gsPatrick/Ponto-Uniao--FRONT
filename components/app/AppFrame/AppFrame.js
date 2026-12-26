"use client";
/**
 * AppFrame: o que vale para todas as telas quando o Ponto União é um aplicativo.
 *
 * Links:       nada leva ao site público. Textos legais e dúvidas abrem em uma
 *              folha (Reader); o resto vira o endereço do aplicativo (lib/apps).
 * Atualização: com versão nova esperando, a próxima troca de tela já entra nela.
 * No navegador, os links seguem normais.
 */
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import useBarColor from "@/hooks/useBarColor";
import useKeyboard from "@/hooks/useKeyboard";
import useUpdate from "@/hooks/useUpdate";
import { inApp, route } from "@/lib/apps";
import { startConfig } from "@/services/config";
import { startRules } from "@/services/rules";

const Reader = dynamic(() => import("@/components/app/Reader/Reader"), { ssr: false });
const TEXTS = { "/termos": "termos", "/privacidade": "privacidade", "/conta-propria": "contaPropria", "/#duvidas": "duvidas" };

export default function AppFrame() {
  const [text, setText] = useState(null);
  const update = useUpdate();
  useKeyboard();
  useBarColor();
  // Depois da primeira pintura: as regras e os contatos que a equipe trocou passam a valer em todas as telas.
  useEffect(() => { startRules(); startConfig(); }, []);

  useEffect(() => {
    const click = (e) => {
      const link = e.target.closest?.("a[href]");
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || link.hasAttribute("download")) return;
      const app = inApp();
      const path = url.pathname + url.search;
      const reader = app && TEXTS[url.pathname + (url.pathname === "/" ? url.hash : "")];
      const to = route(path);
      if (reader) setText(reader);
      else if (app && to !== path) window.location.href = to;
      else if (!link.target && url.pathname !== window.location.pathname && navigator.onLine && update()) window.location.href = link.href;
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("click", click, true);
    // Pede ao aparelho para não apagar os dados do aplicativo quando faltar espaço.
    if (inApp()) navigator.storage?.persist?.().catch(() => {});
    return () => document.removeEventListener("click", click, true);
  }, [update]);

  return text && <Reader id={text} app={inApp()} onClose={() => setText(null)} />;
}
