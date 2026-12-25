"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { explain } from "@/lib/problems";

const PATIENCE = 250; // resposta rápida não mostra espera

/**
 * Uma ação com resposta. run(trabalho) devolve true se deu certo e false se não deu; nunca lança.
 *   const { run, status, problem } = useAction();
 *   if (await run(() => act("payBill", payBill, id))) notify("Fatura paga.");
 * status vai no Button; problem, no Problem. Segundo toque durante a espera não faz nada.
 */
export default function useAction() {
  const [status, setStatus] = useState("idle");
  const [problem, setProblem] = useState(null);
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const run = useCallback(async (work) => {
    if (busy.current) return false;
    busy.current = true;
    setProblem(null);
    const slow = setTimeout(() => alive.current && setStatus("loading"), PATIENCE);
    try { await work(); return true; } catch (e) {
      const p = explain(e);
      if (!e?.code && !e?.status) console.error(e);
      if (p.next === "entrar") window.dispatchEvent(new Event("sessao"));
      if (alive.current) setProblem(p);
      return false;
    } finally { clearTimeout(slow); busy.current = false; if (alive.current) setStatus("idle"); }
  }, []);
  const clear = useCallback(() => setProblem(null), []);
  return { run, status, problem, clear };
}
