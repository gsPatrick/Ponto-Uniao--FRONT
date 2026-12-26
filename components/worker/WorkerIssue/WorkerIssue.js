"use client";
/**
 * Situação de uma missão com problema, dentro dos detalhes.
 * stage: loja (conferindo) → outro (a loja informou outro horário) → revisao (a equipe decide)
 */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { dayShort, hourText, spanText, toHours } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { acceptOffer, askReview, settleIssue, storeDisagrees, teamDecides } from "@/services/missions";
import IssueSheet, { reasonName, TITLE } from "./IssueSheet";
import styles from "./WorkerIssue.module.css";

const NEXT = [
  ["Você informa", "Horário de chegada, de saída e o motivo."],
  ["A loja confere", "Ela compara com os registros dela e responde."],
  ["O valor entra no Pix", "Se os horários forem diferentes, você decide se aceita ou pede revisão."],
];
const STEP = { loja: 1, outro: 1, revisao: 2 };
const range = (from, to, outDay) => `${hourText(toHours(from))} às ${hourText(toHours(to))}${outDay ? `, ${dayShort(outDay).toLowerCase()}` : ""}`;

export default function WorkerIssue({ mission: m, issue, onAct, onDone }) {
  const [asking, setAsking] = useState(false);
  const { run, status, problem } = useAction();
  const done = (text) => { notify(text); onDone(); };
  const reply = (name, fn, text) => async () => { if (await run(() => act(name, Object.assign((id) => { onAct?.(); return fn(id); }, { queued: fn.queued }), m.id))) done(text); };
  const demo = (fn, text, ...args) => () => { onAct?.(); fn(m.id, ...args); done(text); };

  if (!issue.stage) {
    return (
      <div className={styles.root}>
        <h3 className={styles.title}>{TITLE[issue.kind]}</h3>
        <p>Conte a que horas você chegou e saiu. Sem isso, a missão não entra no Pix.</p>
        <ol className={styles.next}>
          {NEXT.map(([name, text]) => <li key={name}><strong>{name}</strong>{text}</li>)}
        </ol>
        <div className={styles.act}><Button full onClick={() => setAsking(true)}>Informar horários</Button></div>
        {asking && <IssueSheet mission={m} kind={issue.kind} onSent={() => { onAct?.(); onDone(); }} onClose={() => setAsking(false)} />}
      </div>
    );
  }

  const { stage, offer } = issue, at = STEP[stage] ?? 1;
  // "horario": o check-in e o check-out existem, mas a loja discorda do tempo.
  const logged = issue.kind === "horario";
  const steps = [logged ? "Check-out feito" : issue.auto ? "Registro recebido" : "Você enviou", stage === "outro" ? "Loja discordou" : "Loja confere", ...(stage === "revisao" ? ["Equipe revisa"] : []), "Entra no Pix"];
  return (
    <div className={styles.root}>
      <ol className={styles.path} style={{ "--n": steps.length, "--i": at }}>
        <span className={styles.lane} aria-hidden="true"><i /></span>
        {steps.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className={i <= at ? styles.past : ""}>{s}</li>)}
      </ol>
      <dl className={styles.facts}>
        <div><dt>{logged || issue.auto ? "Ficou registrado" : "Você informou"}</dt><dd>{range(issue.from, issue.to, issue.outDay)}</dd></div>
        {offer && <div className={styles.offer}><dt>A loja informou</dt><dd>{range(offer.from || issue.from, offer.to, offer.outDay)}</dd></div>}
        {!logged && <div><dt>Motivo</dt><dd>{reasonName(issue.reason)}</dd></div>}
        {!logged && issue.text && !issue.auto && <div><dt>Você contou</dt><dd>{issue.text}</dd></div>}
        {(offer?.text || (logged && issue.text)) && <div><dt>A loja escreveu</dt><dd>{offer?.text || issue.text}</dd></div>}
        <div><dt>Valor em análise</dt><dd>{brl(issue.hours * m.rate)}</dd></div>
      </dl>
      {stage === "outro" && (
        <>
          <p>Pela conta da loja deu {spanText(offer.hours)}, no valor de <strong>{brl(offer.hours * m.rate)}</strong>. Está certo?</p>
          <div className={styles.act}>
          <Problem problem={problem} />
          <Button full status={status} onClick={reply("acceptOffer", acceptOffer, "Combinado. O valor entra no próximo Pix.")}>Aceitar {brl(offer.hours * m.rate)}</Button>
          <Button full variant="quiet" onClick={reply("askReview", askReview, "Pedido de revisão registrado.")}>Não concordo, pedir revisão</Button>
          </div>
        </>
      )}
      {stage === "loja" && <p>{issue.auto ? "O registro chegou sem internet ou com o código errado, então preenchemos estes horários para você. A loja está conferindo. Se algo não bate, corrija." : "A loja está conferindo com os registros dela. Avisamos quando responder."}</p>}
      {stage === "loja" && issue.auto && <Button full onClick={() => setAsking(true)}>Corrigir horários</Button>}
      {asking && <IssueSheet mission={m} kind={issue.kind} onSent={() => { onAct?.(); onDone(); }} onClose={() => setAsking(false)} />}
      {stage === "revisao" && <p>Vocês informaram horários diferentes. Uma pessoa da equipe vai ouvir os dois lados.</p>}
      {!LIVE && stage !== "outro" && (
        <div className={`${styles.demo} ${styles.act}`}>
          <p>Demonstração: escolha a resposta.</p>
          {stage === "loja" ? (
            <>
              <Button variant="secondary" onClick={demo(settleIssue, "Horas confirmadas. O valor entra no próximo Pix.")}>Confirmar horas</Button>
              <Button variant="secondary" onClick={demo(storeDisagrees, "A loja informou outro horário.")}>Loja discorda</Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={demo(teamDecides, "A equipe decidiu.", "pessoa")}>Vale o seu</Button>
              {offer && <Button variant="secondary" onClick={demo(teamDecides, "A equipe decidiu.", "loja")}>Vale o da loja</Button>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
