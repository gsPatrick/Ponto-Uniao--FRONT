"use client";
/**
 * WorkerPause: o que a pessoa vê depois de uma falta.
 * Diz quando volta, por que aconteceu, o que continua valendo e como justificar.
 * Cada dia da suspensão é um U; o ponto já caiu nos dias que passaram.
 */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import { fullTime } from "@/components/worker/WorkerMission/say";
import { addDays, count, dayName, role, shortDate, today, weekday } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { CANCEL_UNTIL } from "@/lib/rules";
import { issueOf, mineOf } from "@/lib/worker";
import { act } from "@/services/act";
import { demoPause, denyAppeal, endPause, justify, PAUSE_DAYS, pauseOf } from "@/services/missions";
import styles from "./WorkerPause.module.css";

const REASONS = [["saude", "Problema de saúde"], ["transporte", "Transporte"], ["familia", "Emergência na família"], ["loja", "A loja me dispensou"], ["erro", "Eu fui trabalhar"], ["outro", "Outro motivo"]];

const WEEK = 7;

function JustifySheet({ onClose }) {
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const { run, status, problem } = useAction();
  const send = async (close) => {
    if (!reason) return notify("Escolha um motivo.");
    if (await run(() => act("justify", justify, { reason, text: text.trim(), on: today() }))) { close(); notify("Justificativa registrada."); }
  };
  return (
    <Sheet title="Justificar falta" onClose={onClose}>
      {(close) => (
        <>
          <div className={styles.field}><h3>O que aconteceu?</h3><Chips label="Motivo" options={REASONS} value={reason} onChange={setReason} /></div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={4} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full aria-disabled={!reason} status={status} onClick={() => send(close)}>Enviar</Button>
          <p className={styles.soft}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>
        </>
      )}
    </Sheet>
  );
}

export default function WorkerPause() {
  const data = useDemo();
  const [asking, setAsking] = useState(false);
  const { run, status, problem } = useAction();
  const pause = pauseOf(data);

  if (!pause) {
    return (
      <>
        <PageHead title="Reservas liberadas" />
        <div className={styles.free}>
          <BrandMark state="join" />
          <p>Nada impede você de reservar missões.</p>
          <Button as={Link} href="/autonomo/missoes">Ver missões</Button>
          <Button variant="quiet" onClick={demoPause}>Simular suspensão</Button>
        </div>
      </>
    );
  }

  const missed = data.missions.find((m) => m.id === pause.mission);
  const now = today();
  // Falta registrada pela loja: a suspensão começa no mesmo dia. No exemplo, no dia seguinte à falta.
  const first = PAUSE_DAYS.some((n) => addDays(pause.on, n) === pause.until) ? pause.on : addDays(pause.on, 1);
  const days = [];
  for (let d = first; d < pause.until; d = addDays(d, 1)) days.push(d);
  const tier = PAUSE_DAYS.indexOf(days.length); // qual linha da tabela vale agora
  const left = days.filter((d) => d >= now).length;
  const kept = mineOf(data.missions).filter(({ m, me }) => !m.canceled && !issueOf(m, me) && ["reservada", "confirmada", "presente"].includes(me.status)).length;
  const reasonOf = (a) => REASONS.find(([id]) => id === a.reason)?.[1] || "Enviada";
  const appeal = pause.appeal && reasonOf(pause.appeal);
  const withdraw = async () => { if (await run(() => act("justify", justify, null))) notify("Justificativa retirada."); };

  return (
    <>
      <PageHead title="Suas reservas estão suspensas" />
      <div className={styles.grid}>
        <section className={styles.hero}>
          <p className={styles.big}><strong>{count(left, "dia", "dias")}</strong>para voltar a reservar</p>
          <ol className={`${styles.days} ${days.length > WEEK ? styles.many : ""}`}>
            {days.map((d) => <li key={d} className={d < now ? styles.past : ""}><BrandMark state={d < now ? "join" : "empty"} /><span>{d === now ? "Hoje" : weekday(d)}</span></li>)}
            <li className={styles.back}><BrandMark state="join" /><span>{weekday(pause.until)}, {shortDate(pause.until)}</span></li>
          </ol>
        </section>

        <section className={styles.card}>
          <h2>O que aconteceu</h2>
          <p>A loja registrou uma falta em uma missão que você tinha reservado. Por isso, você fica {count(days.length, "dia", "dias")} sem reservar.</p>
          {missed && <p className={styles.mission}><strong>{role(missed.role).name}, {missed.place}{missed.unit && `, ${missed.unit}`}</strong>{dayName(missed.date)}, {fullTime(missed)}</p>}
          {appeal ? (
            <div className={styles.foot}><p className={styles.state}><BrandMark state="loading" /><span><strong>Justificativa em análise</strong>{appeal}{pause.appeal.text && <span className={styles.said}>{pause.appeal.text}</span>}</span></p>
              <Problem problem={problem} onRetry={withdraw} />
              <Button variant="quiet" status={status} onClick={withdraw}>Retirar</Button></div>
          ) : pause.denied ? (
            <div className={styles.foot}>
              <p className={styles.state}><BrandMark state="empty" /><span><strong>Justificativa não aceita</strong>{reasonOf(pause.denied)}, enviada em {shortDate(pause.denied.on)}</span></p>
              <p className={styles.mission}><strong>Resposta da equipe</strong>{pause.denied.motivo}</p>
              <p>Tem algo novo para contar? Você pode justificar de novo.</p>
              <Button onClick={() => setAsking(true)}>Justificar de novo</Button>
            </div>
          ) : (
            <div className={styles.foot}><p>Teve um motivo, ou você foi trabalhar? Conte para a gente analisar.</p><Button onClick={() => setAsking(true)}>Justificar falta</Button></div>
          )}
        </section>

        <section className={styles.card}>
          <h2>O que continua valendo</h2>
          <ul className={styles.list}>
            <li><Link href="/autonomo/missoes?aba=minhas"><Icon name="calendar" /><span><strong>Suas reservas</strong>{kept ? `${count(kept)}. Compareça normalmente.` : "Você não tem nenhuma agora."}</span><Icon name="next" /></Link></li>
            <li><Link href="/autonomo/ganhos"><Icon name="wallet" /><span><strong>Seus ganhos</strong>O próximo Pix cai em {shortDate(data.next.date)}.</span><Icon name="next" /></Link></li>
            <li><Link href="/autonomo/missoes?aba=salvas"><Icon name="save" /><span><strong>Vagas salvas</strong>Guarde agora, reserve depois.</span><Icon name="next" /></Link></li>
          </ul>
        </section>

        <section className={styles.card}>
          <h2>Quanto tempo dura</h2>
          <p>Conta as faltas dos últimos 30 dias.</p>
          <ol className={styles.rules}>
            {PAUSE_DAYS.map((n, i) => <li key={n} className={i === tier ? styles.here : ""} aria-current={i === tier ? "true" : undefined}><span>{i + 1}ª falta</span><i style={{ "--w": `${(n / PAUSE_DAYS.at(-1)) * 100}%` }} /><strong>{n} dias</strong></li>)}
          </ol>
          <p className={styles.soft}>Cancelar até {CANCEL_UNTIL} horas antes não conta como falta. Estes prazos são um exemplo, ainda não são a regra oficial.</p>
        </section>

        <div className={styles.demo}><p>Demonstração: escolha a resposta da equipe.</p>{pause.appeal && <Button variant="secondary" onClick={() => { denyAppeal(); notify("Justificativa não aceita."); }}>Não aceitar</Button>}<Button variant="secondary" onClick={() => { endPause(); notify("Reservas liberadas."); }}>Liberar agora</Button></div>
      </div>
      {asking && <JustifySheet onClose={() => setAsking(false)} />}
    </>
  );
}
