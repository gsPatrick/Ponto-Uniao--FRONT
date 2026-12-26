"use client";
/**
 * WorkerPause: o que a pessoa vê depois de uma falta.
 * Também para quem não confirmou a presença: aí não há falta para justificar.
 * Diz quando volta, por que aconteceu, o que continua valendo e como justificar.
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
import { LIVE } from "@/lib/api";
import { count, dayName, parse, role, shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { horas, suspensao } from "@/lib/regras-texto/escrever";
import { nameIn } from "@/lib/config/listas";
import { useConfig } from "@/services/config";
import { rulesOf } from "@/services/rules";
import { earnings, issueOf, mineOf } from "@/lib/worker";
import { act } from "@/services/act";
import { demoPause, denyAppeal, endPause, getSnapshot, justify, pauseEnd, pauseOf } from "@/services/missions";
import useTick from "@/components/worker/WorkerMission/useTick";
import Hero from "./Hero";
import { janela } from "@/lib/regras-texto/escrever";
import styles from "./WorkerPause.module.css";

function JustifySheet({ onClose }) {
  const { motivos, limites } = useConfig();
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
          <div className={styles.field}><h3>O que aconteceu?</h3><Chips label="Motivo" options={motivos.falta} value={reason} onChange={setReason} /></div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={4} maxLength={limites.justificativa} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full aria-disabled={!reason} status={status} onClick={() => send(close)}>Enviar</Button>
          {!LIVE && <p className={styles.soft}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>}
        </>
      )}
    </Sheet>
  );
}

export default function WorkerPause() {
  const data = useDemo();
  const { motivos, desligados } = useConfig();
  const [asking, setAsking] = useState(false);
  const { run, status, problem } = useAction();
  useTick(); // termina na hora certa, com a tela parada
  const pause = pauseOf(data);

  if (!pause) {
    return (
      <>
        <PageHead title="Reservas liberadas" />
        <div className={styles.free}>
          <BrandMark state="join" />
          <p>Nada impede você de reservar missões.</p>
          <Button as={Link} href="/autonomo/missoes">Ver missões</Button>
          {!LIVE && <Button variant="quiet" onClick={demoPause}>Simular suspensão</Button>}
        </div>
      </>
    );
  }

  const missed = data.missions.find((m) => m.id === pause.mission);
  // As regras da reserva que causou a suspensão, e não as de agora.
  const { ABSENCE_WINDOW, CANCEL_UNTIL, CONFIRM_UNTIL, PAUSE_DAYS, PAUSE_UNCONFIRMED } = pause.rules ?? rulesOf(pause.ruleVersion, missed?.role);
  const absent = pause.kind !== "sem-confirmar";
  const hours = pause.hours ?? Math.round((pauseEnd(pause) - parse(pause.on)) / 36e5);
  const tier = absent ? PAUSE_DAYS.indexOf(hours / 24) : -1; // qual linha da tabela vale agora
  const kept = mineOf(data.missions).filter(({ m, me }) => !m.canceled && !issueOf(m, me) && ["reservada", "confirmada", "presente"].includes(me.status)).length;
  const reasonOf = (a) => nameIn(motivos.falta, a.reason, desligados.falta, "Enviada");
  const appeal = pause.appeal && reasonOf(pause.appeal);
  const withdraw = async () => { if (await run(() => act("justify", justify, null))) notify("Justificativa retirada."); };

  return (
    <>
      <PageHead title="Suas reservas estão suspensas" />
      <div className={styles.grid}>
        <Hero pause={pause} hours={hours} />

        <section className={styles.card}>
          <h2>O que aconteceu</h2>
          <p>{absent ? `A loja registrou uma falta em uma missão que você tinha reservado. Por isso, você fica ${suspensao(hours / 24)} sem reservar, e as suas outras reservas caíram.`
            : `Faltou confirmar a presença até ${horas(CONFIRM_UNTIL)} antes do início, e o lugar foi liberado. Por isso, você fica ${suspensao(hours / 24)} sem reservar.`}</p>
          {missed && <p className={styles.mission}><strong>{role(missed.role).name}, {missed.place}{missed.unit && `, ${missed.unit}`}</strong>{dayName(missed.date)}, {fullTime(missed)}</p>}
          {!absent ? <p className={styles.foot}>Não conta como falta, e a suspensão termina sozinha.</p> : appeal ? (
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
            <li><Link href="/autonomo/missoes?aba=minhas"><Icon name="calendar" /><span><strong>Suas reservas</strong>{kept ? `${count(kept)}. Compareça normalmente.` : absent ? "As que você tinha caíram." : "Você não tem nenhuma agora."}</span><Icon name="next" /></Link></li>
            <li><Link href="/autonomo/ganhos"><Icon name="wallet" /><span><strong>Seus ganhos</strong>O próximo Pix cai em {shortDate(earnings(data).next.date)}.</span><Icon name="next" /></Link></li>
            <li><Link href="/autonomo/missoes?aba=salvas"><Icon name="save" /><span><strong>Missões salvas</strong>Guarde agora, reserve depois.</span><Icon name="next" /></Link></li>
          </ul>
        </section>

        <section className={styles.card}>
          <h2>Quanto tempo dura</h2>
          <p>Conta as faltas {janela(ABSENCE_WINDOW)}.</p>
          <ol className={styles.rules}>
            {PAUSE_DAYS.map((n, i) => <li key={i} className={i === tier ? styles.here : ""} aria-current={i === tier ? "true" : undefined}><span>{i + 1}ª falta</span><i style={{ "--w": `${(n / PAUSE_DAYS.at(-1)) * 100}%` }} /><strong>{suspensao(n)}</strong></li>)}
          </ol>
          <p className={styles.soft}>{PAUSE_UNCONFIRMED > 0 && `Quem não confirma a presença fica ${horas(PAUSE_UNCONFIRMED)} sem reservar, sem contar falta. `}Cancelar até {horas(CANCEL_UNTIL)} antes não suspende.</p>
        </section>

        {!LIVE && <div className={styles.demo}><p>{absent ? "Demonstração: escolha a resposta da equipe." : "Demonstração: pule o tempo da suspensão."}</p>{pause.appeal && <Button variant="secondary" onClick={() => { denyAppeal(); notify("Justificativa não aceita."); }}>Não aceitar</Button>}<Button variant="secondary" onClick={() => { endPause(); notify(pauseOf(getSnapshot()) ? "Esta falta saiu. Outra ainda vale." : "Reservas liberadas."); }}>Liberar agora</Button></div>}
      </div>
      {asking && <JustifySheet onClose={() => setAsking(false)} />}
    </>
  );
}
