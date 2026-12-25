"use client";
import { useEffect, useRef, useState } from "react";

const PAUSE = 250;
const START = { status: "idle", error: "", data: null };

/**
 * Confere um valor assim que ele fica completo, sem esperar o envio.
 * action devolve os dados ou lança um erro com texto pronto; com error.wait
 * (ms), tenta de novo sozinho depois desse tempo. status: idle | busy | ok | error
 */
export default function useCheck(value, ready, action) {
  const [state, setState] = useState(START);
  const run = useRef(action);
  run.current = action;
  useEffect(() => {
    if (!ready) { setState(START); return; }
    let live = true;
    let timer;
    const go = () => {
      setState({ ...START, status: "busy" });
      run.current(value).then(
        (data) => live && setState({ status: "ok", error: "", data: data ?? null }),
        (e) => {
          if (!live) return;
          setState({ status: "error", error: e.message, data: null });
          if (e.wait) timer = setTimeout(go, e.wait);
        });
    };
    setState({ ...START, status: "busy" });
    timer = setTimeout(go, PAUSE);
    return () => { live = false; clearTimeout(timer); };
  }, [value, ready]);
  return state;
}
