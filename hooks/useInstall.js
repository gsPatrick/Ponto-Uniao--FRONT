"use client";
import { useCallback, useEffect, useState } from "react";
import { APPS } from "@/lib/apps";

/** Navegador que vive dentro de outro aplicativo não instala nada. */
const INSIDE = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|BytedanceWebview|LinkedInApp|; wv\)/i;

function detect() {
  const ua = navigator.userAgent;
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) return "app";
  // O iPad se apresenta como Mac; o toque entrega.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if ((ios || /Android/.test(ua)) && INSIDE.test(ua)) return "dentro";
  return ios ? "ios" : /Android/.test(ua) ? "android" : "computador";
}

/** Troca, na página aberta, qual dos dois aplicativos o navegador vai instalar. */
function point(id) {
  const manifest = document.querySelector('link[rel="manifest"]');
  const href = `/${id}.webmanifest`;
  if (!manifest || manifest.getAttribute("href") === href) return;
  window.__instalar = null; // o convite guardado era do outro aplicativo
  manifest.setAttribute("href", href);
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute("href", `/icones/${id}-180.png`);
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute("content", APPS[id].short);
}

/**
 * Instalação do aplicativo.
 * device: null (ainda não sabe) | app (já está nele) | ios | android | computador | dentro
 * ready:  o navegador deixa instalar com um toque. O convite chega quando ele quer
 *         e vale uma vez; quem escuta primeiro é o script do layout.
 * status: idle | loading | done
 * Sem id, vale o aplicativo já escolhido na página: dois botões podem conviver.
 */
export default function useInstall(id) {
  const [device, setDevice] = useState(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("idle");

  useEffect(() => {
    setDevice(detect());
    const sync = () => setReady(Boolean(window.__instalar));
    const done = () => { window.__instalar = null; sync(); setStatus("done"); };
    sync();
    window.addEventListener("instalar", sync);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("instalar", sync); window.removeEventListener("appinstalled", done); };
  }, []);

  useEffect(() => { if (id) point(id); setReady(Boolean(window.__instalar)); setStatus("idle"); }, [id]);

  const install = useCallback(async () => {
    const ask = window.__instalar;
    if (!ask) return;
    window.__instalar = null;
    window.dispatchEvent(new Event("instalar")); // o convite vale uma vez: os outros botões ficam sabendo
    setStatus("loading");
    try {
      await ask.prompt();
      const { outcome } = await ask.userChoice;
      setStatus(outcome === "accepted" ? "done" : "idle");
    } catch { setStatus("idle"); }
  }, []);

  /** Instala na hora ou, se o navegador não deixar, abre a página com o passo a passo ou o QR Code. */
  const start = useCallback(() => {
    if (window.__instalar) return install();
    const app = Object.keys(APPS).find((k) => document.querySelector('link[rel="manifest"]')?.getAttribute("href") === `/${k}.webmanifest`) || "autonomo";
    window.location.assign(`${APPS[app].path}${device === "computador" ? "" : "?passos"}`);
  }, [install, device]);

  return { device, ready, status, install, start };
}
