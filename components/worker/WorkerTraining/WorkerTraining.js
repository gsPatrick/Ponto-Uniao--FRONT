"use client";
/** Curso curto. O da função que pede treinamento libera as missões dela; os outros valem quando a loja pede. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { LIVE } from "@/lib/api";
import { ROLES, role } from "@/lib/missions";
import { notify } from "@/lib/notify";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { configNow, useConfig } from "@/services/config";
import { finishTraining } from "@/services/missions";
import { courseDone } from "@/services/profile";
import styles from "./WorkerTraining.module.css";

/** Os cursos de agora: a equipe troca em Sistema. */
export const trainingsNow = () => configNow().apoio.cursos;
export const isRole = (id) => ROLES.some((r) => r.id === id);

/** Nome do curso, mesmo de um que ainda não tem conteúdo aqui. */
export const courseName = (id) => trainingsNow().find((t) => t.id === id)?.name || role(id)?.name || "Curso";
/** Curso que a loja pediu e ainda não temos: vale o combinado com ela, para ninguém ficar preso. */
const spare = (id) => ({ id, name: courseName(id), minutes: 1, points: ["Ao chegar, peça à loja a orientação desta tarefa.", "Não comece nada que você não sabe fazer com segurança."] });

/** done: já concluído, só para rever. */
export default function WorkerTraining({ roleId, done = false, onClose }) {
  useConfig(); // o curso muda na hora
  const item = trainingsNow().find((t) => t.id === roleId) || spare(roleId);
  const [read, setRead] = useState(done ? item.points : []);
  const all = read.length === item.points.length;
  const { run, status, problem } = useAction();
  const finish = async (close) => {
    if (!(await run(() => act("finishTraining", finishTraining, item.id)))) return;
    courseDone(item.id);
    close();
    notify(role(item.id)?.training ? `Função liberada: ${item.name}.` : "Curso concluído.");
  };
  return (
    <Sheet title={isRole(item.id) ? `Curso: ${item.name}` : item.name} onClose={onClose}>
      {(close) => (
        <>
          <p>{done ? "Você já concluiu. Veja de novo quando quiser." : "Marque cada cuidado depois de ler."}</p>
          {item.points.map((p) => (
            <Checkbox key={p} checked={read.includes(p)} onChange={(on) => !done && setRead(on ? [...read, p] : read.filter((x) => x !== p))}>{p}</Checkbox>
          ))}
          <Problem problem={problem} onRetry={() => finish(close)} />
          {done ? <Button full variant="secondary" onClick={close}>Fechar</Button> : <Button full disabled={!all} className={all ? "" : styles.off} status={status} onClick={() => finish(close)}>Concluir curso</Button>}
          <p className={styles.note}>Orientação curta{!LIVE && ", de exemplo"}. Não é um curso oficial nem dá certificado.</p>
        </>
      )}
    </Sheet>
  );
}
