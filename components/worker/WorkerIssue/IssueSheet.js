"use client";
/** A pessoa conta a que horas chegou e saiu quando faltou o check-in ou o check-out. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Chips from "@/components/molecules/Chips/Chips";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { fullTime } from "@/components/worker/WorkerMission/say";
import useAction from "@/hooks/useAction";
import { agreed, clock, dayName, nowAt, role, ruleOf, spanText } from "@/lib/missions";
import { nameIn } from "@/lib/config/listas";
import { notify } from "@/lib/notify";
import { dayOptions, readReport, reportHours as hoursOf, withDay } from "@/lib/relato";
import { act } from "@/services/act";
import { configNow, useConfig } from "@/services/config";
import { ME, reportHours } from "@/services/missions";
import styles from "./WorkerIssue.module.css";

export const TITLE = { entrada: "Faltou o check-in", saida: "Faltou o check-out", horario: "A loja informou outro horário" };
const MINUTE = 1 / 60;
export const reasonName = (id) => { const { motivos, desligados } = configNow(); return nameIn(motivos.acertoDeHoras, id, desligados.acertoDeHoras); };

export default function IssueSheet({ mission: m, kind, onSent, onClose }) {
  const me = m.people.find((p) => p.id === ME);
  const all = agreed(m, me);
  const old = me?.issue?.auto ? me.issue : null; // o servidor preencheu; a pessoa corrige
  // Começa pelo que já se sabe: a entrada registrada e, se a missão ainda não acabou, a hora de agora.
  const [from, setFrom] = useState(() => old?.from || clock(Math.max(me?.in ?? m.start, m.start)));
  const [to, setTo] = useState(() => { if (old) return old.to; const now = Math.floor(nowAt(m) * 60) / 60; return clock(now > m.start && now < m.start + all ? now : m.start + all); });
  const [outDay, setOutDay] = useState(old?.outDay || null); // só quando a missão passa de 24 horas
  const { motivos, limites } = useConfig();
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  // Aceita virar a meia-noite; conta só o que cai dentro do combinado.
  const report = readReport(m, me, { from, to, outDay });
  const { span: worked, left, days } = report, inside = hoursOf(m, me, report);
  const early = inside > 0 && left > nowAt(m) + MINUTE; // a saída ainda não aconteceu
  const ok = inside > 0 && !early;
  const hours = ok ? inside : 0;
  const send = async (e, close) => {
    e?.preventDefault();
    if (!ok || !reason) return setTried(true);
    if (!(await run(() => act("reportHours", reportHours, m.id, { kind, from, to, ...withDay(m, me, left), hours, reason, text: text.trim() })))) return;
    close();
    notify("Horários enviados. A loja vai conferir.");
    onSent?.();
  };
  return (
    <Sheet title={TITLE[kind]} onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => send(e, close)} noValidate>
          <p>{role(m.role).name}, {m.place}. {dayName(m.date)}, {fullTime(m)}.</p>
          <div className={styles.times}>
            <TextField label="Cheguei às" type="time" name="chegada" value={from} state={tried && !ok && !early && !days.length ? "error" : "idle"} onChange={(e) => setFrom(e.target.value)} action={<span />} />
            <TextField label="Saí às" type="time" name="saida" value={to} state={tried && !ok && (early || !days.length) ? "error" : "idle"} error={early ? "Esse horário de saída ainda não chegou." : "Confira: estes horários não batem com a missão."} onChange={(e) => setTo(e.target.value)} action={<span />} />
          </div>
          {days.length > 0 && <div className={styles.field}><h3>Em que dia você saiu?</h3><Chips label="Dia da saída" options={dayOptions(days)} value={days.includes(outDay) ? outDay : null} onChange={setOutDay} />{tried && !worked && <p className={styles.error} role="alert">Escolha o dia da saída.</p>}</div>}
          <div className={styles.field}>
            <h3>O que aconteceu?</h3>
            <Chips label="Motivo" options={motivos.acertoDeHoras} value={reason} onChange={setReason} />
            {tried && !reason && <p className={styles.error} role="alert">Escolha um motivo.</p>}
          </div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={3} maxLength={limites.acertoDeHoras} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <p className={styles.sum}><span>Se a loja confirmar</span><strong><Counter value={hours * m.rate} duration={400} /></strong></p>
          {ok && worked > all + ruleOf(m, "TOLERANCE") && <p className={styles.soft}>Você informou mais tempo do que o combinado. Contamos {spanText(hours)}; o resto precisa ser acertado com a loja.</p>}
          <Problem problem={problem} onRetry={() => send(null, close)} />
          <Button full type="submit" status={status}>Enviar horários</Button>
          <p className={styles.soft}>O valor só entra no Pix depois da resposta da loja.</p>
        </form>
      )}
    </Sheet>
  );
}
