"use client";
/** Confirmar o cancelamento da missão. Dizer o motivo é opcional e não trava: só a equipe do Ponto União lê. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import TextField from "@/components/molecules/TextField/TextField";
import { plural } from "@/lib/company";
import { isOther, nameIn } from "@/lib/config/listas";
import { useConfig } from "@/services/config";
import { cancelMission } from "@/services/missions";
import useTask from "./useTask";
import styles from "./CompanyTeam.module.css";

const MAX = 200; // o limite é o da API
/** Fora do componente: assim só roda ao abrir, e não a cada volta do relógio. */
const toView = (el) => el?.scrollIntoView({ block: "nearest" });

export default function CancelMission({ m, inside, onBack }) {
  const [why, setWhy] = useState(""), [text, setText] = useState(""), task = useTask(), list = useConfig().motivos.cancelamento, other = isOther(list, why);
  const yes = async () => { if (await task.go("sim", "Missão cancelada.", "cancelMission", cancelMission, m.id, other ? text.trim() : nameIn(list, why))) onBack(); };
  return (
    <div className={styles.open} ref={toView}>
      {inside ? <p>Já tem gente na loja para esta missão. Agora não dá para cancelar.</p> : <p>Cancelar esta missão? {m.people.length ? `${plural(m.people.length, "pessoa já reservou", "pessoas já reservaram")} e ${m.people.length === 1 ? "vai" : "vão"} ver que foi cancelada.` : "Ela sai da lista de missões."}{m.prepaid ? " O valor volta para o saldo da unidade." : ""} Não dá para desfazer.</p>}
      {!inside && list.length > 0 && (
        <div className={styles.why}>
          <h4>Por quê? Só se quiser contar</h4>
          <Chips label="Motivo, opcional" options={list} value={why} onChange={(v) => setWhy(v === why ? "" : v)} />
          {other && <TextField tight label="Conte em poucas palavras" value={text} maxLength={MAX} autoComplete="off" onChange={(e) => setText(e.target.value)} />}
          <p>Só a equipe do Ponto União lê.</p>
        </div>
      )}
      {task.trouble}
      <div className={styles.pair}>
        {!inside && <Button full variant="secondary" status={task.on("sim")} onClick={yes}>Sim, cancelar</Button>}
        <Button full variant="quiet" onClick={onBack}>{inside ? "Entendi" : "Manter missão"}</Button>
      </div>
    </div>
  );
}
