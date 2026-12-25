"use client";
/**
 * Uma ação da loja com a resposta ao lado do botão.
 *   const task = useTask();
 *   <Button status={task.on("sim")} onClick={() => task.go("sim", "Falta registrada.", "markAbsent", markAbsent, m.id, p.id)} />
 *   {task.trouble}
 * O primeiro nome diz qual botão espera; o texto só aparece depois que deu certo.
 */
import { useRef } from "react";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";

export default function useTask() {
  const { run, status, problem } = useAction();
  const last = useRef([]);
  const go = async (key, done, name, action, ...args) => {
    if (status !== "idle") return false;
    last.current = [key, done, name, action, ...args];
    const ok = await run(() => act(name, action, ...args));
    if (ok && done) notify(done);
    return ok;
  };
  return { go, on: (key) => (last.current[0] === key ? status : "idle"), trouble: <Problem problem={problem} onRetry={() => go(...last.current)} /> };
}
