"use client";
/**
 * StoreTalk: o que a pessoa e a loja combinam na hora. Atraso, entrada negada e
 * hora extra. As cores vêm de currentColor: serve no painel do Início e no detalhe.
 */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import { canCheckIn, extraAsked, extraClash, fullTime, leftOf, moment, nameOf } from "@/components/worker/WorkerMission/say";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { classAt, saysClass } from "@/lib/classes";
import { hoursUntil, role, ruleOf, spanText } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { termOf } from "@/lib/booking";
import { nameIn } from "@/lib/config/listas";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { answerDenied, answerExtra, ME, reportDenied, teamDecidesDenied, warnLate } from "@/services/missions";
import { useRules } from "@/services/rules";
import styles from "./StoreTalk.module.css";

function LateSheet({ mission, late, onClose }) {
  const { DELAYS } = useRules().values;
  const [min, setMin] = useState(DELAYS.includes(late) ? late : null);
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const send = async (close) => {
    if (!min) return setTried(true);
    if (await run(() => act("warnLate", warnLate, mission.id, min))) { close(); notify("Atraso avisado."); }
  };
  return (
    <Sheet title="Vou me atrasar" onClose={onClose}>
      {(close) => (
        <>
          <p>{nameOf(mission)}. Começa {moment(mission, 0)}.</p>
          <div className={styles.field}><h3>Quanto tempo, mais ou menos?</h3>
            <Chips label="Tempo de atraso" options={DELAYS.map((n) => [n, `${n} min`])} value={min} onChange={setMin} />
            {tried && !min && <p className={styles.error} role="alert">Escolha um tempo.</p>}</div>
          <p className={styles.soft}>O horário da missão não muda. {ruleOf(mission, "TOLERANCE") > 0 ? `Passando de ${spanText(ruleOf(mission, "TOLERANCE"))} de atraso, o` : "O"} valor conta a partir do seu check-in.</p>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full status={status} onClick={() => send(close)}>Avisar a loja</Button>
          {!LIVE && mission.company !== "modelo" && <p className={styles.soft}>Demonstração: esta loja é um exemplo e não recebe o aviso.</p>}
        </>
      )}
    </Sheet>
  );
}

function DeniedSheet({ mission, onDenied, onClose }) {
  const { motivos, limites } = useConfig();
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const deny = Object.assign((...args) => { onDenied?.(); return reportDenied(...args); }, { queued: true });
  const send = async (close) => {
    if (!reason) return setTried(true);
    if (await run(() => act("reportDenied", deny, mission.id, { reason, text: text.trim() }))) { close(); notify("Registrado. A loja vai responder."); }
  };
  return (
    <Sheet title="Não me deixaram entrar" onClose={onClose}>
      {(close) => (
        <>
          <p>Conte agora, enquanto está na loja. Não conta como falta, e a missão sai das suas próximas.</p>
          <div className={styles.field}><h3>O que disseram?</h3>
            <Chips label="Motivo" options={motivos.entradaNegada} value={reason} onChange={setReason} />
            {tried && !reason && <p className={styles.error} role="alert">Escolha um motivo.</p>}</div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={3} maxLength={limites.entradaNegada} value={text} onChange={(e) => setText(e.target.value)} placeholder="Com quem você falou?" /></label>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full status={status} onClick={() => send(close)}>Registrar</Button>
          <p className={styles.soft}>Está em perigo? Saia do local e use Emergência, no Início.</p>
        </>
      )}
    </Sheet>
  );
}

/** Botões de aviso. O atraso abre quando o prazo para cancelar fecha; a entrada negada, com o check-in. */
export function TellStore({ mission, me, onDenied }) {
  const [sheet, setSheet] = useState("");
  const late = me.status === "confirmada" && !mission.canceled && hoursUntil(mission) <= termOf(me, "CANCEL_UNTIL", mission.role) && leftOf(mission, me) > 0;
  if (!late && !sheet) return null;
  return (
    <div className={styles.tell}>
      {me.late > 0 && <p className={styles.told}><Icon name="clock" /><span>Você avisou que chega cerca de {me.late} minutos depois.</span></p>}
      <div className={styles.pair}>
        <button type="button" onClick={() => setSheet("atraso")}>{me.late ? "Mudar o aviso" : "Vou me atrasar"}</button>
        {canCheckIn(mission, me) && <button type="button" onClick={() => setSheet("barrada")}>Não me deixaram entrar</button>}
      </div>
      {sheet === "atraso" && <LateSheet mission={mission} late={me.late} onClose={() => setSheet("")} />}
      {sheet === "barrada" && <DeniedSheet mission={mission} onDenied={onDenied} onClose={() => setSheet("")} />}
    </div>
  );
}

/** Pedido de hora extra: a loja pede, a pessoa decide. Depois da resposta, mostra o que ficou combinado. */
export function ExtraAsk({ mission: m, me }) {
  const { missions } = useDemo();
  const [{ turmas }] = useSettings();
  const { run, problem } = useAction();
  if (!me.extra || !["reservada", "confirmada", "presente"].includes(me.status)) return null;
  const { hours, stage } = me.extra;
  const span = spanText(hours);
  if (stage === "aceita") return <p className={styles.told}><Icon name="check" /><span>Você aceitou ficar mais {span}.</span></p>;
  if (stage === "recusada") return <p className={styles.told}><Icon name="clock" /><span>Você preferiu não ficar mais tempo. Vale o horário combinado.</span></p>;
  if (!extraAsked(m, me)) return m.canceled ? null : <p className={styles.told}><Icon name="clock" /><span>O pedido de mais {span} venceu sem resposta. Vale o horário combinado.</span></p>;
  const clash = extraClash(m, me, missions);
  const lesson = !clash && classAt({ ...m, hours: m.hours + hours }, turmas);
  const answer = async (ok) => { if (await run(() => act("answerExtra", answerExtra, m.id, ok))) notify(ok ? "Combinado. O novo horário já vale." : "Tudo certo. Vale o horário combinado."); };
  return (
    <section className={styles.extra} aria-label="Pedido de hora extra">
      <h3>A loja pediu mais {span}</h3>
      <p>Você sairia {moment(m, m.hours + hours)}, e receberia mais {brl(hours * m.rate)}. A escolha é sua, e recusar não conta como falta.</p>
      {clash && <p><strong>Você já tem uma missão neste horário:</strong> {role(clash.role).name}, {fullTime(clash)}. Para ficar mais, cancele a outra antes.</p>}
      {lesson && <p><strong>Você tem uma turma neste horário:</strong> {saysClass(lesson)}. Para ficar mais, cancele a inscrição antes.</p>}
      <Problem problem={problem} />
      <div className={styles.pair}>
        {!clash && !lesson && <button type="button" className={styles.yes} onClick={() => answer(true)}>Quero ficar</button>}
        <button type="button" onClick={() => answer(false)}>Não quero</button>
      </div>
    </section>
  );
}

const STAGE = {
  loja: ["Esperando a loja", "Ela vai dizer o que aconteceu. Avisamos quando responder."],
  certa: ["A loja confirmou que você veio", "Não conta como falta. O pagamento deste caso ainda não tem regra definida e não entra no próximo Pix."],
  revisao: ["Em revisão", "A loja contou outra versão. Uma pessoa da equipe vai ouvir os dois lados. Até lá, não conta como falta."],
};
/** A equipe do Ponto União ouviu os dois lados e decidiu. */
const DECIDED = {
  certa: ["A equipe conferiu que você veio", STAGE.certa[1]],
  falta: ["A equipe manteve a falta", "Se você não concorda, justifique a falta ou toque em Relatar problema."],
};
/** Entrada negada, dentro dos detalhes. */
export function DeniedState({ mission, me }) {
  const { reason, text, stage = "loja" } = me.denied || {};
  const { decisao } = me.denied || {};
  const { motivos, desligados } = useConfig();
  const [title, about] = decisao ? DECIDED[decisao.resultado] || DECIDED.falta : STAGE[stage] || STAGE.loja;
  const team = (ok) => () => { teamDecidesDenied(mission.id, ok); notify("A equipe decidiu."); };
  const reply = (ok) => () => { answerDenied(mission.id, ME, ok); notify(ok ? "A loja confirmou." : "O caso foi para revisão."); };
  return (
    <section className={styles.denied}>
      <h3>Não deixaram você entrar</h3>
      <dl>
        <div><dt>O que disseram</dt><dd>{nameIn(motivos.entradaNegada, reason, desligados.entradaNegada, "Outro motivo")}</dd></div>
        {text && <div><dt>Você contou</dt><dd>{text}</dd></div>}
        {decisao?.motivo && <div><dt>Resposta da equipe</dt><dd>{decisao.motivo}</dd></div>}
      </dl>
      <p><strong>{title}.</strong> {about}</p>
      {!LIVE && stage === "revisao" && !decisao && (
        <div className={styles.demo}>
          <p>Demonstração: escolha a decisão da equipe.</p>
          <div className={styles.pair}><button type="button" onClick={team(true)}>Você veio</button><button type="button" onClick={team(false)}>Falta</button></div>
        </div>
      )}
      {!LIVE && stage === "loja" && (
        <div className={styles.demo}>
          <p>Demonstração: escolha a resposta da loja.</p>
          <div className={styles.pair}><button type="button" onClick={reply(true)}>Confirma</button><button type="button" onClick={reply(false)}>Discorda</button></div>
        </div>
      )}
    </section>
  );
}
