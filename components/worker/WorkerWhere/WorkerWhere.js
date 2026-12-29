"use client";
/**
 * WorkerWhere: a localização durante a missão.
 *   padrão       não desenha nada. Em qualquer tela do autônomo, manda onde a pessoa está de tempos em tempos, do check-in ao fim.
 *   WhereLine    a frase no cartão da missão: a pessoa sempre sabe se está ligada, e liga com um toque.
 * Com a tela apagada ou o aplicativo fechado, nada é lido: o navegador não deixa, e a política promete isso.
 */
import { useEffect } from "react";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import useWhere from "@/hooks/useWhere";
import { agreed, nowAt } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { checkWhere, whereNow } from "@/lib/where";
import { act } from "@/services/act";
import { shareWhere } from "@/services/missions";
import { useRules } from "@/services/rules";
import styles from "./WorkerWhere.module.css";

const LOOK = 20000;
let last = { id: "", at: 0 }; // fora da tela: trocar de página não manda de novo
let stopped = "";
/** A missão que a pessoa está fazendo agora, até a hora combinada do fim. */
export const doingNow = (missions = []) => missions.find((m) => { const me = m.people.find((p) => p.id === "voce"); return me?.status === "presente" && !m.canceled && nowAt(m) < m.start + agreed(m, me); });
/** Vale agora? A equipe liga em Sistema, e a pessoa desliga em Privacidade. */
export const useShares = () => { const [settings] = useSettings(); return !!useRules().values.PLACE && settings.localizacao !== "nunca"; };

async function send(id, every) {
  if (document.hidden || !navigator.onLine || stopped === id || (last.id === id && Date.now() - last.at < every * 60000)) return;
  last = { id, at: Date.now() };
  const spot = await whereNow();
  if (!spot) return;
  try { const r = await act("shareWhere", shareWhere, id, spot); if (r?.seguir === false) stopped = id; } catch {} // a próxima tentativa vem sozinha
}

export default function WorkerWhere() {
  const data = useDemo(), shares = useShares(), on = useWhere() === "on", every = useRules().values.PLACE_EVERY;
  const id = shares ? doingNow(data?.missions)?.id : "";
  useEffect(() => { if (id) checkWhere(); else stopped = ""; }, [id]);
  useEffect(() => {
    if (!id || !on) return;
    const go = () => { if (doingNow(data?.missions)?.id === id) send(id, every); };
    go();
    const timer = setInterval(go, LOOK);
    document.addEventListener("visibilitychange", go);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", go); };
  }, [id, on, every, data]);
  return null;
}

export function WhereLine({ mission }) {
  const shares = useShares(), state = useWhere();
  if (!shares || !doingNow([mission])) return null;
  const turnOn = async () => { if (!(await whereNow())) notify("Libere a localização nos ajustes do aparelho e tente de novo."); };
  return (
    <p className={styles.line} data-on={state === "on" || undefined}>
      <span>{state === "on" ? "Localização ligada até o fim da missão. Só a nossa equipe vê." : "Localização desligada."}</span>
      {state !== "on" && <button type="button" onClick={turnOn}>Ligar</button>}
    </p>
  );
}
