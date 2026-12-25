"use client";
/** Devices: os aparelhos com a conta aberta, dentro de Segurança. Para encerrar este aqui, a linha de baixo é "Sair da conta". */
import { useCallback, useEffect, useState } from "react";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { dayName } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { endOthers, endSession, listSessions } from "@/services/account";
import { act } from "@/services/act";
import styles from "./Items.module.css";

const MANY = 2; // com dois ou mais outros aparelhos, vale um botão só
const dayOf = (iso) => { const d = new Date(iso); return dayName(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`).toLowerCase(); };
const nameOf = (s) => s.aparelho || s.navegador || "Aparelho";

export default function Devices() {
  const [, , store] = useSettings();
  const [list, setList] = useState(null);
  const [at, setAt] = useState(""); // onde mostrar o problema
  const look = useAction();
  const { run, status, problem, clear } = useAction();
  const { run: runLook } = look;
  const load = useCallback(() => runLook(async () => setList(await listSessions(store))), [runLook, store]);
  useEffect(() => { load(); }, [load]);

  const end = async (s) => { setAt(s.id); if (await run(() => act("endSession", endSession, store, s.id))) { notify("Aparelho desconectado."); load(); } };
  const endAll = async () => { setAt("todos"); if (await run(() => act("endOthers", endOthers, store))) { notify("Só este aparelho continua conectado."); load(); } };
  const wait = (id) => status === "loading" && at === id;
  const trouble = (id, again) => at === id && <Problem problem={problem} onRetry={again} onRefresh={() => { clear(); load(); }} />;
  if (!list) return look.problem ? <Problem problem={look.problem} onRetry={load} /> : <div className={styles.line} aria-busy="true" />;
  const others = list.filter((s) => !s.atual);
  return (
    <div className={styles.devices}>
      {list.map((s) => (
        <div key={s.id} className={styles.device}>
          <div className={styles.line}>
            <span className={styles.text}><strong>{s.atual ? "Este aparelho" : nameOf(s)}</strong>{s.atual ? [s.aparelho, s.navegador].filter(Boolean).join(", ") : [s.navegador, `Último acesso: ${dayOf(s.ultimoAcesso)}`].filter(Boolean).join(". ")}</span>
            {s.atual
              ? <span className={styles.value}>Conectado</span>
              : <button type="button" className={styles.act} aria-busy={wait(s.id)} onClick={() => end(s)}>{wait(s.id) ? "Saindo" : "Desconectar"}<span className="sr-only">, {nameOf(s)}</span></button>}
          </div>
          {trouble(s.id, () => end(s))}
        </div>
      ))}
      {others.length >= MANY && <div className={styles.device}><button type="button" className={styles.act} aria-busy={wait("todos")} onClick={endAll}>Sair de todos os outros</button>{trouble("todos", endAll)}</div>}
    </div>
  );
}
