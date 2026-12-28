"use client";
import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { notify } from "@/lib/notify";
import { newer } from "@/lib/version";

const EVERY = 10 * 60000;
const JUST = 4000; // acabou de abrir ou de voltar: trocar agora não interrompe nada
const KEEP = /\/(cadastro|nova)$/; // telas com trabalho ainda não salvo
const DONE = "ponto.atualizado";
const TRIED = "ponto.versao"; // recarregou e a tela veio velha de novo: não insiste na mesma versão

/**
 * Atualização automática. O aparelho procura versão nova ao abrir, ao voltar para
 * o aplicativo e a cada dez minutos. Ela baixa sozinha (pwa/worker.js) e a tela só
 * recarrega quando não atrapalha: logo na abertura, com o aplicativo em segundo
 * plano ou na próxima troca de tela. Nunca com algo digitado ou uma folha aberta.
 * O admin não guarda telas no aparelho (sem pwa/worker.js): ali, basta comparar a versão publicada com a da tela.
 * Devolve uma função que diz se há versão nova esperando e, se houver, a assume:
 * quem chamou precisa trocar de página.
 */
export default function useUpdate() {
  const path = usePathname();
  const area = /^\/(autonomo|empresa|admin)(?=\/|$)/.exec(path)?.[1];
  const waiting = useRef(false);
  const typed = useRef(false);
  const take = useCallback(() => {
    if (!waiting.current) return false;
    waiting.current = false; // sair da página também conta como segundo plano: sem isto, ela recarregaria no lugar
    try { sessionStorage.setItem(DONE, "1"); } catch {}
    return true;
  }, []);
  useEffect(() => { typed.current = false; }, [path]);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(DONE)) return;
      sessionStorage.removeItem(DONE);
      const t = setTimeout(() => notify("Aplicativo atualizado."), 1200);
      return () => clearTimeout(t);
    } catch {}
  }, []);

  useEffect(() => {
    const sw = navigator.serviceWorker;
    // Em desenvolvimento fica desligado: outros projetos usam o mesmo localhost.
    if (process.env.NODE_ENV !== "production" || !area || (!sw && area !== "admin")) return;
    let reg;
    let had = !!sw?.controller;
    let since = Date.now();
    const calm = () => !typed.current && !KEEP.test(window.location.pathname) && !document.querySelector("dialog[open]") && !document.activeElement?.matches("input, textarea, select");
    const apply = () => {
      if (calm() && navigator.onLine && take()) window.location.reload();
    };
        const took = () => {
      if (!had) { had = true; return; } // primeira instalação, não é atualização
      waiting.current = true;
      if (document.hidden || Date.now() - since < JUST) apply();
    };
    const look = () => (area === "admin"
      ? fetch("/sw.js", { cache: "no-store" }).then((r) => (r.ok ? r.text() : "")).then((s) => {
        const v = newer(s, process.env.VERSAO);
        if (!v || waiting.current || sessionStorage.getItem(TRIED) === v) return;
        sessionStorage.setItem(TRIED, v); had = true; took();
      }).catch(() => {})
      : reg?.update().catch(() => {}));
    const seen = () => { if (document.hidden) return apply(); since = Date.now(); look(); };
    const input = (e) => { if (e.target.matches("textarea, input:not([type=checkbox], [type=radio])")) typed.current = true; };

    if (area === "admin") look();
    else sw.register("/sw.js", { scope: `/${area}`, updateViaCache: "none" }).then((r) => { reg = r; look(); }).catch(() => {});
    const timer = setInterval(look, EVERY);
    if (area !== "admin") sw.addEventListener("controllerchange", took);
    document.addEventListener("visibilitychange", seen);
    document.addEventListener("input", input);
    window.addEventListener("online", look);
    window.addEventListener("procurar", look);
    return () => {
      clearInterval(timer);
      sw?.removeEventListener("controllerchange", took);
      document.removeEventListener("visibilitychange", seen);
      document.removeEventListener("input", input);
      window.removeEventListener("online", look);
      window.removeEventListener("procurar", look);
    };
  }, [area, take]);

  return take;
}
