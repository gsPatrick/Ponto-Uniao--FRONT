"use client";
/** As missões que a pessoa já marcou. A equipe escolhe quais cancelar: nenhuma cai sozinha. Quem já está na loja aparece à parte, com o telefone de lá. */
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import { Names, Part, Soft } from "@/components/admin/Kit";
import { plural } from "@/lib/company";
import { dayShort, time } from "@/lib/missions";
import styles from "./People.module.css";

export const missions = (n) => plural(n, "missão", "missões");
const what = (m) => `${m.role}. ${m.place}, ${m.unit}`, when = (m) => `${dayShort(m.date)}, ${time(m)}`;
export default function Bookings({ list, picked, onPick }) {
  const { agora, futuras } = list, whole = futuras.length > 0 && futuras.every((m) => picked.includes(m.id));
  if (list.vem || (list.falhou && !agora.length && !futuras.length)) return <Soft>{list.vem ? "Procurando as missões marcadas." : "Não deu para ver as missões marcadas. Volte e abra de novo antes de decidir."}</Soft>;
  if (!agora.length && !futuras.length) return <Soft>A pessoa não tem missão marcada.</Soft>;
  return (
    <>
      {agora.length > 0 && <Part title="Trabalhando agora"><Names items={agora.map((m) => ({ id: m.id, name: when(m), text: what(m) }))} /><Soft>Esta não dá para cancelar por aqui. Fale com a loja: <a href={`tel:${agora[0].phone.replace(/\D/g, "")}`}>{agora[0].phone}</a>.</Soft></Part>}
      {futuras.length > 0 && (
        <fieldset className={styles.pick}><legend>Quer cancelar alguma missão marcada?</legend>
          {futuras.length > 1 && <button type="button" onClick={() => onPick(whole ? [] : futuras.map((m) => m.id))}>{whole ? "Tirar a escolha" : "Selecionar todas as futuras"}</button>}
          {futuras.map((m) => <Checkbox key={m.id} checked={picked.includes(m.id)} onChange={(on) => onPick(on ? [...picked, m.id] : picked.filter((x) => x !== m.id))}><strong>{when(m)}</strong><span>{what(m)}</span><span>{m.confirmou ? "Já confirmou presença" : "Ainda não confirmou presença"}</span></Checkbox>)}
        </fieldset>
      )}
    </>
  );
}
/** As frases do cancelamento, para "O que acontece depois". */
export const cancelSays = (n, total) => (n ? [`${missions(n)} ${n === 1 ? "é cancelada" : "são canceladas"}. Não conta como falta, e o lugar abre para outra pessoa.`, "A loja lê só que o lugar abriu de novo. O valor continua guardado para quem assumir."] : total ? ["As missões marcadas continuam. Você não escolheu nenhuma para cancelar."] : []);
