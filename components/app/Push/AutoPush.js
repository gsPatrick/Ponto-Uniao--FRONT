"use client";
/**
 * Faz os avisos saírem sozinhos. Fica montado nas duas áreas e cuida das duas:
 * na demonstração elas dividem o aparelho, então o que a loja faz avisa o autônomo.
 * Com a pessoa olhando a própria área, o sino basta; nada interrompe a tela.
 */
import { configNow } from "@/services/config";
import { useEffect } from "react";
import useDemo from "@/hooks/useDemo";
import useOnline from "@/hooks/useOnline";
import useSettings from "@/hooks/useSettings";
import { APPS } from "@/lib/apps";
import { agenda, news } from "@/lib/push/auto";
import { allowed } from "@/lib/push/messages";
import { companyStore, workerStore } from "@/services/settings";

const KEY = "ponto.avisados";
const SENT = "ponto.agenda";
const CALM = 700;
const MANY = 3; // acima disto, um aviso só com a conta
const KEEP = 1500;
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
/** Duas abas abertas não avisam duas vezes. */
const alone = (fn) => (navigator.locks ? navigator.locks.request("ponto-avisos", fn) : fn());
const ready = () => "serviceWorker" in navigator && "Notification" in window && Notification.permission === "granted";

async function show(area, list) {
  const reg = await navigator.serviceWorker.getRegistration(`/${area}`);
  if (!reg?.active) return;
  const all = list.length > MANY ? [{ title: APPS[area].short, body: `Você tem ${list.length} avisos novos.`, path: "", kind: "varios" }] : list;
  for (const n of all) {
    await reg.showNotification(n.title, {
      body: n.body, lang: "pt-BR", dir: "ltr", tag: n.id || `${area}-${n.kind}`, icon: `/icones/${area}-192.png`, badge: "/icones/aviso-96.png",
      timestamp: Date.now(), data: { url: `${window.location.origin}/${area}${n.path}` },
    });
  }
}

export default function AutoPush({ area }) {
  const data = useDemo();
  const online = useOnline();
  const [worker] = useSettings(workerStore);
  const [company] = useSettings(companyStore);

  useEffect(() => {
    if (!data) return;
    const stores = { autonomo: worker, empresa: company };
    const t = setTimeout(() => alone(async () => {
      const seen = read(KEY);
      const same = seen.born === data.born;
      const next = { born: data.born };
      const out = [];
      for (const [a, s] of Object.entries(stores)) {
        const list = news(a, data, s);
        const old = same ? seen[a] : null; // dados novos em folha: tudo que já está lá não é novidade
        const fresh = old ? list.filter((n) => !old.includes(n.id) && !s.lidos.includes(n.id)) : [];
        next[a] = [...new Set([...list.map((n) => n.id), ...(old || [])])].slice(0, KEEP);
        const looking = a === area && !document.hidden;
        const go = fresh.filter((n) => allowed(a, n.kind, s, new Date().getHours(), configNow().avisos));
        if (go.length && !looking && ready()) out.push([a, go]);
      }
      write(KEY, next); // antes de mostrar: um erro não vira aviso repetido
      for (const [a, list] of out) await show(a, list).catch(() => {});
    }), CALM);
    return () => clearTimeout(t);
  }, [data, worker, company, area]);

  // Com hora marcada: o servidor recebe a lista sempre que ela muda.
  useEffect(() => {
    if (!data || !online) return;
    const t = setTimeout(() => alone(async () => {
      if (!ready()) return;
      const sent = read(SENT);
      for (const [a, s] of [["autonomo", worker], ["empresa", company]]) {
        try {
          const reg = await navigator.serviceWorker.getRegistration(`/${a}`);
          const sub = s.canalCelular && (await reg?.pushManager.getSubscription());
          if (!sub) { delete sent[a]; continue; }
          const items = agenda(a, data, s);
          const mark = JSON.stringify([sub.endpoint, items]);
          if (sent[a] === mark || (!items.length && !sent[a])) continue;
          const res = await fetch("/api/avisos/agenda", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub, area: a, items }) });
          if (res.ok) sent[a] = mark;
        } catch {} // tenta de novo na próxima mudança ou abertura
      }
      write(SENT, sent);
    }), CALM * 2);
    return () => clearTimeout(t);
  }, [data, worker, company, online]);
  return null;
}
