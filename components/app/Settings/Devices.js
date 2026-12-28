"use client";
/** Devices: os aparelhos com a conta aberta, dentro de Segurança. Para encerrar este aqui, a linha de baixo é "Sair da conta". */
import { useCallback, useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import DeviceIcon from "@/components/atoms/DeviceIcon/DeviceIcon";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { dayName, iso } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { endOthers, endSession, listSessions } from "@/services/account";
import { act } from "@/services/act";
import styles from "./Items.module.css";

/** "hoje, 14:20", "ontem, 9:05" ou "25/12, 14:20". */
const whenOf = (at) => {
  const d = new Date(at), near = dayName(iso(d)).toLowerCase(), hour = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${["hoje", "ontem"].includes(near) ? near : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, ${hour}`;
};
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
      <ul>
        {list.map((s) => (
          <li key={s.id} className={styles.device}>
            <DeviceIcon session={s} />
            <p className={styles.text}><strong>{nameOf(s)}</strong>{s.aparelho && s.navegador && <span>{s.navegador}</span>}<span>{s.atual ? "Conectado agora" : `Último uso: ${whenOf(s.ultimoAcesso)}`}</span></p>
            {s.atual ? <b className={styles.here}>Este aparelho</b>
              : <button type="button" className={styles.end} aria-busy={wait(s.id)} onClick={() => end(s)}>{wait(s.id) ? "Saindo" : "Desconectar"}<span className="sr-only">, {nameOf(s)}</span></button>}
            {trouble(s.id, () => end(s))}
          </li>
        ))}
      </ul>
      {others.length > 0 && <div className={styles.everyone}><p>Não reconhece algum? Desconecte e troque a sua senha.</p><Button full variant="secondary" status={wait("todos") ? "loading" : "idle"} onClick={endAll}>Sair de todos os outros</Button>{trouble("todos", endAll)}</div>}
    </div>
  );
}
