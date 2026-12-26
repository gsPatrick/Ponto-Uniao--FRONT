"use client";
/** Turmas presenciais: dia, lugar, quantos lugares restam, e entrar ou sair. Quem confirma a conclusão é a equipe. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { canLeave, classAt, ended, leaveBy, leftIn, meIn, saysClass, shown, started, whenOf } from "@/lib/classes";
import { role, time } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { clashOf } from "@/lib/worker";
import { act } from "@/services/act";
import { classesOf, joinClass, leaveClass } from "@/services/classes";
import { partOn } from "@/lib/parts";
import { rulesOf, useRules } from "@/services/rules";
import styles from "./Courses.module.css";

const PAGE = 6;
const HELP = "/autonomo/configuracoes?topico=ajuda";
const until = (me) => rulesOf(me.ruleVersion).CLASS_CANCEL_UNTIL;
const DONE = {
  concluiu: ["join", "Você concluiu", "A equipe confirmou a sua conclusão."],
  presente: ["join", "Presença confirmada", "Falta a equipe confirmar a conclusão."],
  faltou: ["empty", "Você não foi", "A equipe marcou que você não veio. Se for engano, fale com o suporte."],
};
/** O que dizer para quem está na turma: [desenho, título, texto]. */
function myState(t, me) {
  if (t.canceled) return ["empty", "Turma cancelada", t.reason];
  if (DONE[me.stage]) return DONE[me.stage];
  if (ended(t)) return ["loading", "A turma terminou", "A equipe ainda vai confirmar a sua presença."];
  if (started(t)) return ["join", "Acontecendo agora", "Procure a equipe no local."];
  return ["join", "Seu lugar está garantido", canLeave(t, me, until(me)) ? `Dá para cancelar até ${leaveBy(t, me, until(me))}.` : "O prazo para cancelar terminou. Se não puder ir, fale com o suporte."];
}
/** Por que não dá para entrar, ou "". */
function blocked(t, missions, list) {
  if (!t.date) return "A inscrição abre quando a equipe marcar o dia.";
  if (started(t)) return "Esta turma já começou.";
  const m = clashOf(t, missions), other = classAt(t, list);
  if (m) return `Você já tem uma missão neste horário: ${role(m.role).name}, ${time(m)}.`;
  return other ? `Você já tem uma turma neste horário: ${saysClass(other)}.` : "";
}
function LeaveSheet({ t, onClose }) {
  const { run, status, problem } = useAction();
  const leave = async (close) => { if (await run(() => act("leaveClass", leaveClass, t.id))) { close(); notify("Inscrição cancelada."); } };
  return (
    <Sheet title="Cancelar inscrição" onClose={onClose}>
      {(close) => (
        <>
          <p><strong>{t.name}</strong>, {whenOf(t).toLowerCase()}.</p>
          <p>O seu lugar fica livre para outra pessoa. Se mudar de ideia, só entra se ainda houver lugar.</p>
          <Problem problem={problem} onRetry={() => leave(close)} />
          <Button full status={status} onClick={() => leave(close)}>Cancelar inscrição</Button>
        </>
      )}
    </Sheet>
  );
}
function ClassCard({ t, missions, list, onLeave }) {
  const { run, status, problem } = useAction();
  const me = meIn(t), left = leftIn(t), why = me ? "" : blocked(t, missions, list);
  const join = async () => { if (await run(() => act("joinClass", joinClass, t.id))) notify("Inscrição feita."); };
  const [mark, title, text] = me ? myState(t, me) : [];
  const stuck = me && !t.canceled && (me.stage === "faltou" || (!me.stage && !started(t) && !canLeave(t, me, until(me))));
  return (
    <li>
      <h3>{t.name}</h3>
      <p>{t.text}</p>
      <dl>
        <div><dt>Quando</dt><dd>{whenOf(t)}</dd></div>
        <div><dt>Onde</dt><dd>{t.place}</dd></div>
        {t.how && <div><dt>Como participar</dt><dd>{t.how}</dd></div>}
        {t.date && !me && <div><dt>Lugares</dt><dd>{!left ? "Esgotado" : left === 1 ? "Resta 1 lugar" : `Restam ${left} de ${t.seats}`}</dd></div>}
      </dl>
      <div className={styles.join}>
        {me && <p className={styles.mine}><BrandMark key={title} state={mark} /><span><strong>{title}</strong>{text}</span></p>}
        {!me && why && <p className={styles.note}>{why}</p>}
        <Problem problem={problem} onRetry={join} />
        {!me && !why && left > 0 && <Button status={status} onClick={join} aria-label={`Quero participar, ${t.name}, ${whenOf(t)}`}>Quero participar</Button>}
        {me && !t.canceled && canLeave(t, me, until(me)) && <Button variant="secondary" onClick={() => onLeave(t)} aria-label={`Cancelar inscrição, ${t.name}`}>Cancelar inscrição</Button>}
        {stuck && <Button as={Link} variant="secondary" href={HELP}>Falar com o suporte</Button>}
      </div>
    </li>
  );
}
export default function Classes({ data, settings }) {
  const [leaving, setLeaving] = useState(null);
  const on = partOn("turmas", useRules().values);
  const all = classesOf(settings), list = shown(all).filter((t) => on || meIn(t)); // desligadas, só as que a pessoa já tem
  if (!list.length) return <div className={styles.none}><Blank soft title="Nenhuma turma marcada" text="Quando houver um curso presencial, o dia e o lugar aparecem aqui." /></div>;
  return (
    <>
      <Paged items={list} size={PAGE} label="Páginas de turmas">{(part) => <ul className={styles.classes}>{part.map((t) => <ClassCard key={t.id} t={t} missions={data.missions} list={all} onLeave={setLeaving} />)}</ul>}</Paged>
      {!LIVE && <p className={styles.note}>Turmas de exemplo.</p>}
      {leaving && <LeaveSheet t={leaving} onClose={() => setLeaving(null)} />}
    </>
  );
}
