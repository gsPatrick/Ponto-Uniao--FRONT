"use client";
/**
 * As missões que a pessoa já reservou, da mais próxima à mais distante. A equipe escolhe quais cancelar: nenhuma cai sozinha.
 * Quem já está dentro da loja aparece à parte, sem caixa de marcar, com o contato de lá.
 */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import { Row, Rows } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import { Effect, Note, Part } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { jobName } from "@/lib/equipe/samples";
import { missionWhen, PERSON } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { cancelBookings, teamAct } from "@/services/equipe/actions";
import styles from "./Bookings.module.css";

export const missions = (n) => count(n, "missão", "missões");
const place = (m) => [m.loja, m.unidadeNome].filter(Boolean).join(", ");
export default function Bookings({ list, picked, onPick }) {
  const inside = list.filter((m) => m.dentro), next = list.filter((m) => !m.dentro), all = next.length > 0 && next.every((m) => picked.includes(m.id));
  if (!list.length) return <Note>A pessoa não tem missão reservada.</Note>;
  return (
    <>
      {inside.length > 0 && <Part title="Trabalhando agora"><Rows>{inside.map((m) => <Row key={m.id} title={`${jobName(m.role)}, ${missionWhen(m).toLowerCase()}`} text={place(m)}>{m.telefone ? <a href={`tel:${m.telefone.replace(/\D/g, "")}`}>{m.telefone}</a> : m.email}</Row>)}</Rows><Note>Esta missão não dá para cancelar por aqui. Fale com a loja.</Note></Part>}
      {next.length > 0 && (
        <fieldset className={styles.root}><legend>Missões reservadas</legend>
          {next.length > 1 && <button type="button" className={styles.all} onClick={() => onPick(all ? [] : next.map((m) => m.id))}>{all ? "Desmarcar todas" : "Selecionar todas as futuras"}</button>}
          {next.map((m) => (
            <Checkbox key={m.id} checked={picked.includes(m.id)} onChange={(on) => onPick(on ? [...picked, m.id] : picked.filter((x) => x !== m.id))}>
              <span className={styles.item}><strong>{missionWhen(m)}</strong><span>{jobName(m.role)}</span><span>{place(m)}</span><small>{PERSON[m.status] === "Confirmou" ? "Já confirmou presença" : "Ainda não confirmou presença"}</small></span>
            </Checkbox>
          ))}
        </fieldset>
      )}
      {picked.length > 0 && <Effect title={`Cancelar ${missions(picked.length)}`}><p>Não conta como falta. O lugar reabre para outra pessoa, e a loja não paga por esta. O valor continua reservado para quem assumir e só volta ao saldo se o lugar ficar vazio até o fim.</p></Effect>}
    </>
  );
}
/** O que não deu para cancelar. O alerta já entrou: aqui só se tenta de novo. */
export function Leftover({ left, onLeft }) {
  const { run, status, problem, clear } = useAction();
  const again = async () => { let rest = left; if (await run(() => teamAct("cancelBooking", async () => { rest = await cancelBookings(left.map((x) => x.m), left[0].person); }))) onLeft(rest); };
  return (
    <div className={styles.left} role="alert">
      <h3>Não deu para cancelar {missions(left.length)}</h3>
      <Rows>{left.map(({ m, why }) => <Row key={m.id} title={`${jobName(m.role)}, ${missionWhen(m).toLowerCase()}`} text={why} />)}</Rows>
      <Problem problem={problem} onRetry={again} onRefresh={clear} />
      <Button full variant="secondary" status={status} onClick={again}>Tentar de novo</Button>
    </div>
  );
}
