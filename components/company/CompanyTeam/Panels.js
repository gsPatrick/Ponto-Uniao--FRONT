"use client";
/** O que a loja decide sobre uma pessoa da equipe. Cada painel abre embaixo do nome dela. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Stepper from "@/components/molecules/Stepper/Stepper";
import TextField from "@/components/molecules/TextField/TextField";
import { reasonName } from "@/components/worker/WorkerIssue/IssueSheet";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { late, priced, walletOf } from "@/lib/company";
import { agreed, cutShort, endOf, hoursUntil, nowAt, pay, ruleOf, spanText, workedHours } from "@/lib/missions";
import { dayOptions, readReport, withDay } from "@/lib/relato";
import { nameIn } from "@/lib/config/listas";
import { useConfig } from "@/services/config";
import { brl } from "@/lib/themes";
import { ME, acceptOffer, answerDenied, answerExtra, askReview, confirmHours, fillHours, letIn, letOut, markAbsent, offerExtra, proposeHours, settleIssue, storeDisagrees } from "@/services/missions";
import { rulesOf } from "@/services/rules";
import { autoConfirm, counted, field, first, hourAt, pauseText, range, stillIn } from "./state";
import useTask from "./useTask";
import styles from "./CompanyTeam.module.css";

const STEP = 0.5; // a hora extra é pedida de meia em meia hora
const MINUTE = 1 / 60;
/** Para onde o valor vai depois da conferência. */
export const goes = (m) => (m.prepaid ? "O valor sai do saldo da unidade." : "O valor vai para a próxima fatura.");

/** Entrada e saída digitadas pela loja. fixed: a entrada já é conhecida e não muda. */
function Times({ m, p, start, end, fixed, max, same, ask, send, task, reason = false, onSend, onBack }) {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [outDay, setOutDay] = useState(null); // só quando a missão passa de 24 horas
  const { span: hours, left, days } = readReport(m, p, { from, to, outDay }, max);
  const equal = same != null && Math.abs(hours - same) < MINUTE / 2;
  const ok = hours > 0 && hours <= max + MINUTE / 2 && !equal;
  const why = days.length && !hours ? "Escolha o dia da saída." : equal ? "Esse já é o tempo contado." : `A saída vem depois da entrada, e o total vai até ${spanText(max)}.`;
  const submit = (e) => {
    e.preventDefault();
    if (!ok) return setTried(true);
    onSend(from, to, text.trim(), withDay(m, p, left).outDay);
  };
  const state = tried && !ok ? "error" : "idle";
  return (
    <form className={styles.other} onSubmit={submit} noValidate>
      <p>{ask}</p>
      <div className={fixed ? undefined : styles.times}>
        {!fixed && <TextField tight label="Entrada" type="time" name="entrada" value={from} state={state} onChange={(e) => setFrom(e.target.value)} action={<span />} />}
        <TextField tight label="Saída" type="time" name="saida" value={to} state={state} onChange={(e) => setTo(e.target.value)} action={<span />} />
      </div>
      {days.length > 0 && <div className={styles.field}><strong>Dia da saída</strong><Chips label="Dia da saída" options={dayOptions(days)} value={days.includes(outDay) ? outDay : null} onChange={setOutDay} /></div>}
      {state === "error" ? <p role="alert" className={styles.error}>{why}</p> : ok && <p className={styles.soft}>{spanText(hours)}, {brl(hours * m.rate)}.</p>}
      {reason && <label className={styles.field}><strong>Explique, se quiser</strong><textarea rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></label>}
      {task.trouble}
      <Button full type="submit" variant="secondary" status={task.on("horario")}>{send}</Button>
      {onBack && <Button full variant="quiet" onClick={onBack}>Voltar</Button>}
    </form>
  );
}

/** Horário informado por quem ficou sem check-in ou check-out. */
export function Told({ m, p }) {
  const { issue } = p;
  const [other, setOther] = useState(false);
  const task = useTask();
  return (
    <>
      <dl className={styles.told}>
        <div><dt>Trabalhou</dt><dd>{range(issue.from, issue.to, issue.outDay)}</dd></div>
        <div><dt>Horas</dt><dd>{spanText(issue.hours)}</dd></div>
        <div><dt>Valor</dt><dd>{brl(issue.hours * m.rate)}</dd></div>
        {reasonName(issue.reason) && <div><dt>Motivo</dt><dd>{reasonName(issue.reason)}</dd></div>}
      </dl>
      {issue.text && <p className={styles.quote}>“{issue.text}”</p>}
      {stillIn(m, p) ? <p role="status"><strong>{first(p)} ainda está trabalhando.</strong> Confira depois das {range(issue.to, issue.to).split(" às ")[0]}, a hora de sair.</p> : other ? (
        <Times m={m} p={p} task={task} fixed start={issue.from} end={issue.to} max={issue.hours} same={issue.hours} ask={`A que horas ${first(p)} saiu? A pessoa pode aceitar ou pedir revisão.`} send="Enviar horário"
          onSend={(_, to, __, day) => task.go("horario", `Horário enviado para ${first(p)}.`, "storeDisagrees", storeDisagrees, m.id, to, p.id, day)} onBack={() => setOther(false)} />
      ) : (
        <div className={styles.pair}>
          {task.trouble}
          <Button full variant="secondary" status={task.on("certo")} onClick={() => task.go("certo", `Horários confirmados. ${goes(m)}`, "settleIssue", settleIssue, m.id, p.id)}>Está certo</Button>
          <Button full variant="quiet" onClick={() => setOther(true)}>Foi outro horário</Button>
        </div>
      )}
    </>
  );
}

/** A loja informou outro horário. Pessoa de exemplo não tem quem responda, então a demonstração responde por ela. */
export function Offered({ m, p }) {
  const task = useTask();
  return (
    <div className={styles.pair}>
      <p role="status"><strong>Esperando a resposta de {first(p)}.</strong> Pode aceitar ou pedir revisão.</p>
      {!LIVE && <p className={styles.soft}>Demonstração: responder por {first(p)}.</p>}
      {task.trouble}
      {!LIVE && <div className={styles.demo}><Button full variant="quiet" status={task.on("sim")} onClick={() => task.go("sim", `${first(p)} aceitou. ${goes(m)}`, "acceptOffer", acceptOffer, m.id, p.id)}>Aceitar</Button><Button full variant="quiet" status={task.on("nao")} onClick={() => task.go("nao", "O caso foi para revisão.", "askReview", askReview, m.id, p.id)}>Pedir revisão</Button></div>}
    </div>
  );
}

/** Entrada, saída, horas e valor de quem terminou. */
export function Hours({ m, p }) {
  const [other, setOther] = useState(false);
  const [settings] = useSettings();
  const task = useTask();
  const alone = autoConfirm(m, p, settings.autoHoras);
  const real = p.in != null && p.out != null;
  const hours = workedHours(m, p);
  const max = agreed(m, p);
  return (
    <>
      <dl className={styles.told}>
        <div><dt>Entrada</dt><dd>{p.in == null ? "Sem registro" : hourAt(p.in)}</dd></div>
        <div><dt>Saída</dt><dd>{p.out == null ? "Sem registro" : hourAt(p.out)}</dd></div>
        <div><dt>Horas contadas</dt><dd>{spanText(hours)}</dd></div>
        <div><dt>Valor</dt><dd>{brl(hours * m.rate)}</dd></div>
      </dl>
      <p className={styles.soft}>{!real ? `Sem os dois registros, vale o combinado: ${spanText(max)}.` : cutShort(m, p) ? `O combinado era ${spanText(max)}. Conta só o tempo trabalhado.` : "Conta o tempo combinado."}{p.manual ? " A pessoa entrou sem código." : ""}{alone && ` Sem a sua resposta, as horas se confirmam sozinhas ${alone}.`}</p>
      {other ? (
        <Times m={m} p={p} task={task} reason start={field(Math.max(p.in ?? m.start, m.start))} end={field(Math.min(p.out ?? m.start + max, m.start + max))} max={max} same={hours} ask={`Informe o horário certo. ${first(p)} pode aceitar ou pedir revisão.`} send="Enviar horário"
          onSend={(from, to, text, day) => task.go("horario", `Horário enviado para ${first(p)}.`, "proposeHours", proposeHours, m.id, p.id, from, to, text, day)} onBack={() => setOther(false)} />
      ) : (
        <div className={styles.pair}>
          {task.trouble}
          <Button full variant="secondary" status={task.on("certo")} onClick={() => task.go("certo", `Horas confirmadas. ${goes(m)}`, "confirmHours", confirmHours, m.id, p.id)}>Confirmar horas</Button>
          <Button full variant="quiet" onClick={() => setOther(true)}>Foi outro horário</Button>
        </div>
      )}
    </>
  );
}

function AskAbsent({ m, p, onBack }) {
  const task = useTask();
  return (
    <div className={styles.pair}>
      <p>Registrar a falta de {first(p)}? Você não paga por este lugar, e as reservas da pessoa ficam suspensas por {pauseText(m, p)}, conforme as faltas recentes. Foi engano? Você tem {spanText(rulesOf(p.ruleVersion, m.role).UNDO_ABSENCE)} para desfazer.</p>
      {task.trouble}
      <Button full variant="secondary" status={task.on("falta")} onClick={() => task.go("falta", "Falta registrada.", "markAbsent", markAbsent, m.id, p.id)}>Registrar falta</Button>
      <Button full variant="quiet" onClick={onBack}>Voltar</Button>
    </div>
  );
}

/** Terminou e falta um registro: a pessoa veio e a loja conta os horários, ou faltou. */
export function Missing({ m, p }) {
  const came = p.status === "presente";
  const [way, setWay] = useState(came ? "horas" : "");
  const task = useTask();
  if (way === "falta") return <AskAbsent m={m} p={p} onBack={() => setWay("")} />;
  if (way === "horas") return (
    <Times m={m} p={p} task={task} start={field(Math.max(p.in ?? m.start, m.start))} end={field(m.start + agreed(m, p))} max={agreed(m, p)} ask={came ? `${first(p)} não fez o check-out. Informe os horários, e as horas já ficam confirmadas.` : `Que horas ${first(p)} chegou e saiu? As horas já ficam confirmadas.`} send="Salvar horários"
      onSend={(from, to, _, day) => task.go("horario", `Horários salvos. ${goes(m)}`, "fillHours", fillHours, m.id, p.id, from, to, day)} onBack={came ? undefined : () => setWay("")} />
  );
  return (
    <div className={styles.pair}>
      <p>A missão terminou sem o check-in de {first(p)}. O que aconteceu?</p>
      <Button full variant="secondary" onClick={() => setWay("horas")}>Veio, informar horários</Button>
      <Button full variant="quiet" onClick={() => setWay("falta")}>Faltou</Button>
    </div>
  );
}

/** O código não funcionou, mas a pessoa está na porta. */
export function Entry({ m, p }) {
  const [absent, setAbsent] = useState(false);
  const task = useTask();
  // Quem avisou o atraso tem até a hora que disse.
  const waited = late(m, p) && hoursUntil(m) * 60 + (p.late || 0) <= 0;
  if (absent) return <AskAbsent m={m} p={p} onBack={() => setAbsent(false)} />;
  return (
    <div className={styles.pair}>
      <p>O código não funcionou? Libere a entrada de {first(p)}. Vale o horário de agora, {hourAt(nowAt(m))}, e fica marcado que a loja liberou.</p>
      {task.trouble}
      <Button full variant="secondary" status={task.on("entra")} onClick={() => task.go("entra", `Entrada de ${first(p)} liberada.`, "letIn", letIn, m.id, p.id)}>Liberar entrada</Button>
      {waited && <Button full variant="quiet" onClick={() => setAbsent(true)}>Não veio</Button>}
    </div>
  );
}

function Extra({ m, p }) {
  const data = useDemo();
  const [n, setN] = useState(1);
  const task = useTask();
  const { extra } = p;
  const who = first(p);
  if (extra?.stage === "aceita") return <p><strong>{who} aceitou ficar mais {spanText(extra.hours)}.</strong> A saída passa para as {hourAt(endOf(m) + extra.hours)}.</p>;
  if (extra?.stage === "recusada") return <p><strong>{who} não pode ficar.</strong> A saída continua às {hourAt(endOf(m))}.</p>;
  if (extra) return (
    <div className={styles.pair}>
      <p role="status"><strong>Você pediu mais {spanText(extra.hours)}.</strong> Esperando a resposta de {who}.</p>
      {task.trouble}
      {!LIVE && p.id !== ME && <><p className={styles.soft}>Demonstração: responder por {who}.</p>
        <div className={styles.demo}><Button full variant="quiet" onClick={() => task.go("sim", "", "answerExtra", answerExtra, m.id, true, p.id)}>Aceitar</Button><Button full variant="quiet" onClick={() => answerExtra(m.id, false, p.id)}>Recusar</Button></div></>}
    </div>
  );
  const hours = n * STEP;
  const cost = priced(m, pay(m) + hours * m.rate) - priced(m, pay(m));
  const short = m.prepaid && cost > walletOf(data, m.unitId ?? m.unit);
  return (
    <div className={styles.pair}>
      <Stepper label="Mais tempo" value={n} text={spanText(hours)} min={1} max={ruleOf(m, "EXTRA_MAX") / STEP} onChange={setN} less="Meia hora a menos" more="Meia hora a mais" />
      <p className={styles.soft}>{short ? "O saldo desta unidade não cobre esse tempo." : `Até as ${hourAt(endOf(m) + hours)}, por mais ${brl(cost)}${m.taxa ? ", com a taxa" : ""}. ${who} decide se fica.`}</p>
      {task.trouble}
      {!short && <Button full variant="secondary" status={task.on("mais")} onClick={() => task.go("mais", `Pedido enviado para ${who}.`, "offerExtra", offerExtra, m.id, p.id, hours)}>Pedir mais tempo</Button>}
    </div>
  );
}

/** Quem está na loja: pedir mais tempo ou registrar a saída sem código. */
export function Inside({ m, p }) {
  const [asking, setAsking] = useState(false);
  const task = useTask();
  const hours = workedHours(m, { ...p, out: nowAt(m) });
  if (asking) return (
    <div className={styles.pair}>
      <p>Registrar a saída de {first(p)} agora, às {hourAt(nowAt(m))}? Contam {spanText(hours)}, {brl(hours * m.rate)}. Fica marcado que a loja liberou.</p>
      {task.trouble}
      <Button full variant="secondary" status={task.on("sai")} onClick={() => task.go("sai", `Saída de ${first(p)} registrada.`, "letOut", letOut, m.id, p.id)}>Registrar saída</Button>
      <Button full variant="quiet" onClick={() => setAsking(false)}>Voltar</Button>
    </div>
  );
  return (
    <>
      <Extra m={m} p={p} />
      <div className={styles.apart}><Button full variant="quiet" onClick={() => setAsking(true)}>Saída sem código</Button></div>
    </>
  );
}

/** A pessoa disse que não deixaram entrar: a loja confirma ou discorda. */
export function Denied({ m, p }) {
  const { reason, text } = p.denied;
  const { motivos, desligados } = useConfig();
  const task = useTask();
  const answer = (ok) => task.go(ok ? "sim" : "nao", ok ? "Resposta salva. Não conta como falta." : "O caso foi para revisão.", "answerDenied", answerDenied, m.id, p.id, ok);
  return (
    <div className={styles.pair}>
      <p>{first(p)} disse que veio e não conseguiu entrar.</p>
      <dl className={styles.told}><div><dt>Motivo</dt><dd>{nameIn(motivos.entradaNegada, reason, desligados.entradaNegada, "Não informado")}</dd></div></dl>
      {text && <p className={styles.quote}>“{text}”</p>}
      <p className={styles.soft}>Se foi isso mesmo, não conta como falta. Se não foi, o Ponto União revisa o caso.</p>
      {task.trouble}
      <Button full variant="secondary" status={task.on("sim")} onClick={() => answer(true)}>Foi isso mesmo</Button>
      <Button full variant="quiet" status={task.on("nao")} onClick={() => answer(false)}>Não foi assim</Button>
    </div>
  );
}

/** Entrada, saída, horas e valor em uma linha, depois do trabalho. */
export function summary(m, p) {
  if (p.status === "analise") {
    const { issue } = p;
    if (issue.offer) return `Você informou ${range(issue.offer.from || issue.from, issue.offer.to, issue.offer.outDay)}: ${spanText(issue.offer.hours)}, ${brl(issue.offer.hours * m.rate)}`;
    return `${range(issue.from, issue.to, issue.outDay)}. ${spanText(issue.hours)}, ${brl(issue.hours * m.rate)}`;
  }
  if (p.status !== "finalizada") return "";
  const times = p.in != null && p.out != null ? `${hourAt(p.in)} às ${hourAt(p.out)}. ` : "";
  return `${times}${spanText(counted(m, p))}, ${brl(counted(m, p) * m.rate)}`;
}
