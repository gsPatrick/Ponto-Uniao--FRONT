"use client";
/** Uma parte de um relatório. Enquanto a nova não chega, a de antes continua na tela. Só a resposta do último filtro vale. */
import { useEffect, useState } from "react";
import useDemo from "@/hooks/useDemo";
import { LIVE } from "@/lib/api";
import { explain } from "@/lib/problems";
import { readReport } from "@/services/reports";

const TYPING = 300; // digitar na busca não pede uma resposta por letra
export default function useReport(area, report, f, page, stop) {
  const [at, setAt] = useState({ data: null, loading: true, problem: null }), [turn, setTurn] = useState(0), demo = useDemo(), key = JSON.stringify(f), changed = LIVE ? null : demo;
  useEffect(() => {
    if (stop) return;
    let alive = true;
    setAt((was) => ({ ...was, loading: true }));
    const go = setTimeout(async () => {
      try { const data = await readReport(area, report, f, page); if (alive) setAt({ data, loading: false, problem: null }); } catch (e) {
        if (!alive) return;
        const problem = explain(e);
        if (!e?.code && !e?.status) console.error(e);
        if (problem.next === "entrar") window.dispatchEvent(new Event("sessao"));
        setAt({ data: null, loading: false, problem });
      }
    }, LIVE ? TYPING : 0);
    return () => { alive = false; clearTimeout(go); };
  }, [area, report, key, page, stop, turn, changed]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...at, again: () => setTurn((n) => n + 1) };
}
