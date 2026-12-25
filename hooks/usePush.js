"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import useSettings from "@/hooks/useSettings";
import { forget, inApp } from "@/lib/apps";
import { act } from "@/services/act";
import { getTrouble } from "@/services/trouble";

const REST = 14 * 86400000; // "Agora não" vale por duas semanas
const PATIENCE = 45000; // o primeiro registro no serviço do navegador pode passar de 20 segundos
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const same = (buf, key) => { const a = new Uint8Array(buf || 0), b = bytes(key); return a.length === b.length && a.every((x, i) => x === b[i]); };
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const can = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** Registra este aparelho. Aproveita o registro que existir, se ainda for da nossa chave. */
async function subscribe(area) {
  const res = await fetch("/api/avisos");
  if (!res.ok) throw new Error("servidor");
  const { chave } = await res.json();
  const scope = `/${area}`;
  // Em desenvolvimento ninguém registrou ainda; na versão publicada é o mesmo registro do useUpdate.
  await navigator.serviceWorker.register("/sw.js", { scope, updateViaCache: "none" });
  let reg;
  for (let i = 0; i < 100 && !(reg = await navigator.serviceWorker.getRegistration(scope))?.active; i++) await new Promise((r) => setTimeout(r, 150));
  const old = await reg.pushManager.getSubscription();
  if (old && same(old.options.applicationServerKey, chave)) return old;
  await old?.unsubscribe();
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(chave) });
}

/**
 * Avisos no aparelho (push) da área atual.
 * state: null (ainda não sabe)
 *        instalar   iPhone fora do aplicativo: a Apple só libera no instalado
 *        sem        este navegador não tem
 *        perguntar  nunca pedimos
 *        bloqueado  a pessoa negou; só ela libera, nos ajustes do aparelho
 *        ligado | desligado
 *        falhou     permitido e pedido, mas este aparelho não está na lista de quem recebe
 * O pedido do sistema só pode ser feito uma vez: turnOn() sempre nasce de um toque.
 */
export default function usePush(area) {
  const [settings, save] = useSettings();
  const wanted = settings.canalCelular;
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const turning = useRef(false); // ligando: a conferência espera, senão desfaz o registro que está nascendo

  // Ao abrir e ao voltar: confere se o aparelho e a escolha ainda combinam. O iPhone às vezes perde o registro; aqui ele volta.
  const check = useCallback(async () => {
    if (turning.current) return;
    if (!can()) return setState(isIos() && !inApp() ? "instalar" : "sem");
    if (Notification.permission === "denied") return setState("bloqueado");
    if (Notification.permission === "default") return setState("perguntar");
    if (!wanted) { forget(area); return setState("desligado"); }
    try {
      if (getTrouble() === "servidor") throw new Error("servidor"); // Simular
      await subscribe(area);
      setState("ligado");
    } catch { setState((s) => (navigator.onLine ? "falhou" : s || "ligado")); } // sem internet não dá para saber: fica como estava
  }, [area, wanted]);
  useEffect(() => {
    check();
    const back = () => { if (!document.hidden) check(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [check]);

  /** Devolve "ligado", "bloqueado", "perguntar" (a pessoa fechou a pergunta) ou "falhou". */
  const turnOn = async () => {
    setBusy(true);
    turning.current = true;
    try {
      const said = await Notification.requestPermission(); // primeiro de tudo: depois de esperar algo, o toque não vale mais
      if (said !== "granted") { const s = said === "denied" ? "bloqueado" : "perguntar"; setState(s); return s; }
      let timer;
      try { await Promise.race([subscribe(area), new Promise((_, no) => { timer = setTimeout(() => no(new Error("demorou")), PATIENCE); })]); } finally { clearTimeout(timer); }
      save("canalCelular", true);
      setState("ligado");
      return "ligado";
    } catch { return "falhou"; } finally { turning.current = false; setBusy(false); }
  };
  const turnOff = async () => { save("canalCelular", false); await forget(area); setState("desligado"); };

  /** Pede ao servidor um exemplo para este aparelho. */
  const test = (kind) => act("testPush", send, kind);
  const send = async (kind) => {
    const sub = await subscribe(area);
    const res = await fetch("/api/avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub, area, kind }) });
    if (!res.ok) throw Object.assign(new Error("O teste não saiu."), { code: (await res.json().catch(() => ({}))).error || "falhou", status: res.status });
  };

  const resting = Date.now() - settings.pushDepois < REST;
  return { state, busy, check, turnOn, turnOff, test, resting, later: () => save("pushDepois", Date.now()) };
}
