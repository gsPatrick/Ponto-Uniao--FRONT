"use client";
/**
 * WorkerNow: a missão do momento, do aceite até a avaliação.
 *
 * Driver:  o estado da missão. O ponto espera longe (reservada), paira sobre o
 *          U (confirmada), cai no lugar (check-in) e a cor do painel muda.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import QrScan, { canScan } from "@/components/molecules/QrScan/QrScan";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import StoreRating from "@/components/worker/StoreRating/StoreRating";
import MissionReceipt from "@/components/worker/MissionReceipt/MissionReceipt";
import { ExtraAsk, TellStore } from "@/components/worker/StoreTalk/StoreTalk";
import { canCheckIn, canConfirm, fullTime, hourAt, leftOf, mapUrl, moment, noShirt, problemOf, unconfirmedText } from "@/components/worker/WorkerMission/say";
import useTick from "@/components/worker/WorkerMission/useTick";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { agreed, confirmOpens, dayName, dayShort, hoursUntil, nowAt, role, ruleOf, spanText, startsIn, workedHours } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { lostTerm, termOf } from "@/lib/booking";
import { horas } from "@/lib/regras-texto/escrever";
import { brl } from "@/lib/themes";
import IssueSheet from "@/components/worker/WorkerIssue/IssueSheet";
import { useShares, WhereLine } from "@/components/worker/WorkerWhere/WorkerWhere";
import { whereNow, within } from "@/lib/where";
import { pixOf } from "@/lib/worker";
import { act } from "@/services/act";
import { useRules } from "@/services/rules";
import { checkCode, checkIn, checkInManual, checkOut, confirmPresence, demoArrive, demoFinish, pauseOf } from "@/services/missions";
import { shirtTerms } from "@/lib/shirt";
import styles from "./WorkerNow.module.css";

const DOT = { reservada: [-34, -13], confirmada: [0, -17], presente: [0, 0], finalizada: [0, 0], problema: [31, 31], barrada: [31, 31] };
const HOLD = 620;
const SPOT_WAIT = 5000; // a localização não segura o check-in além disso
const SWAP = 320; // uma folha termina de sair antes de a outra entrar

/** Sair antes do fim: o valor de agora, antes de pedir o código. */
function EarlyExit({ mission: m, me, onGo, onStay }) {
  useTick();
  const out = nowAt(m);
  const hours = workedHours(m, { ...me, out });
  const all = agreed(m, me);
  return (
    <>
      <p>{hours > 0 ? `A missão termina ${moment(m, all)}. Quem sai antes recebe pelos minutos trabalhados.` : nowAt(m) < m.start ? "A missão ainda não começou. Saindo agora, nada entra no Pix." : "Você acabou de entrar. Saindo agora, nada entra no Pix."}</p>
      <dl className={styles.early}>
        {me.in != null && <div><dt>Entrada</dt><dd>{hourAt(me.in)}</dd></div>}
        <div><dt>Agora</dt><dd>{hourAt(out)}</dd></div>
        <div><dt>Tempo que conta</dt><dd>{spanText(hours)}</dd></div>
        <div><dt>Você recebe</dt><dd>{brl(hours * m.rate)}</dd></div>
        <div><dt>Combinado</dt><dd>{brl(all * m.rate)}</dd></div>
      </dl>
      <Button full onClick={onStay}>Continuar na missão</Button>
      <Button full variant="quiet" onClick={onGo}>Sair por {brl(hours * m.rate)}</Button>
    </>
  );
}

function CodeSheet({ mission, me, out, onNoCode, onClose }) {
  // Dentro da tolerância o valor não muda, então não há o que confirmar.
  const [asking, setAsking] = useState(() => out && leftOf(mission, me) > ruleOf(mission, "TOLERANCE"));
  const [code, setCode] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState(""); // câmera ou QR Code
  const { run, status: sending, problem, clear } = useAction();
  const status = done ? "done" : sending;
  // Código errado aparece no próprio campo; o resto, ao lado do botão.
  const wrong = problem?.code === "codigo" ? problem.text : "";
  const [stuck, setStuck] = useState(false);
  const [qr, setQr] = useState(false); // o navegador lê QR Code?
  const [scan, setScan] = useState(false);
  useEffect(() => { canScan().then(setQr); }, []);
  const input = useRef(null);
  const timer = useRef();
  // A localização começa a ser lida com a folha aberta: o aparelho pergunta aqui, onde a tela explica para quê.
  const shares = useShares(), spot = useRef(null), must = !out && useRules().values.PLACE && !!termOf(me, "PLACE_REQUIRED", mission.role);
  useEffect(() => { if (shares && !asking) spot.current = whereNow(); }, [shares, asking]);
  const place = async () => {
    const got = shares ? await within(spot.current ?? whereNow(), SPOT_WAIT) : null;
    if (got) return got;
    if (shares) spot.current = whereNow();
    if (must && navigator.onLine) throw Object.assign(new Error(shares ? "Libere a localização neste aparelho para fazer o check-in." : "Ligue a localização em Configurações, Privacidade, para fazer o check-in."), { code: "sem-localizacao", status: 422 });
    return null;
  };
  useEffect(() => { input.current?.focus(); }, [asking]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const change = async (v, close) => {
    setCode(v);
    if (v) { setError(""); clear(); }
    if (v.length < 6 || status !== "idle") return;
    const ok = await run(async () => {
      // Sem internet não há como conferir: o código vai junto na fila, e a loja confere se não bater.
      if (navigator.onLine) await act("checkCode", checkCode, mission.id, v);
      await act(out ? "checkOut" : "checkIn", out ? checkOut : checkIn, mission.id, v, await place());
    });
    if (!ok) { setCode(""); input.current?.focus(); return; }
    setDone(true);
    timer.current = setTimeout(() => { close(); notify(out ? "Check-out feito. A loja vai confirmar as horas." : "Check-in feito. Boa missão!"); }, HOLD);
  };
  const enter = async (close) => { if (await run(async () => act("checkInManual", checkInManual, mission.id, await place()))) { close(); notify("Chegada registrada sem código."); } };
  const read = (text, close) => {
    setScan(false);
    const found = text.match(/\d{6}/)?.[0];
    if (found) change(found, close); else setError("Este QR Code não é de uma missão. Confira com a loja.");
  };
  return (
    <Sheet title={asking ? "Sair antes do fim?" : out ? "Fazer check-out" : "Fazer check-in"} onClose={onClose}>
      {(close) => (asking ? <EarlyExit mission={mission} me={me} onGo={() => setAsking(false)} onStay={close} /> :
        <>
          <p>{scan ? "Aponte para o QR Code da loja." : qr ? "Leia o QR Code da loja ou digite o código de seis números." : "Peça o código de seis números a quem responde pela loja."}</p>
          {shares && !scan && <p className={styles.spot}>{out ? "Guardamos onde você está na saída. Depois dela, a localização para." : `Se o aparelho pedir, libere a localização. Só a nossa equipe vê onde você está, e só durante a missão${must ? ". Sem ela, o check-in não abre" : ""}.`}</p>}
          {scan && <><QrScan onRead={(text) => read(text, close)} onFail={(why) => { setScan(false); setError(why); }} /><Button full variant="quiet" onClick={() => setScan(false)}>Digitar o código</Button></>}
          {qr && !scan && status === "idle" && <Button full onClick={() => { setError(""); setScan(true); }}><Icon name="camera" />Ler QR Code</Button>}
          {!scan && <CodeInput ref={input} value={code} onChange={(v) => change(v, close)} error={error || wrong} busy={status !== "idle"} done={status === "done"} />}
          {!wrong && <Problem problem={problem} onRetry={stuck ? () => enter(close) : undefined} />}
          {!LIVE && <p className={styles.demo}>Demonstração: o código desta missão é <strong>{mission.code}</strong>.</p>}
          {!stuck ? <button type="button" className={styles.stuck} onClick={() => (out ? (close(), onNoCode()) : setStuck(true))}>Não consegui o código</button> : (
            <div className={styles.manual}>
              <p>Registramos que você chegou agora. Como faltou o código, a loja confere seus horários no fim, e o pagamento pode demorar mais.</p>
              <Button full variant="secondary" status={done ? "idle" : status} onClick={() => enter(close)}>Registrar chegada sem código</Button>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}

/** "Começa em 2 h 10 min". Some quando falta mais de um dia ou já começou. */
function Countdown({ mission }) {
  const left = startsIn(mission);
  return left && <span className={styles.count}>Começa em {left}</span>;
}

/** O que fazer agora, em uma ou duas frases. */
function guide(m, me, issue) {
  if (issue) return issue.stage === "outro" ? "A loja informou um horário diferente do seu. Veja e responda."
    : `Esta missão terminou sem ${issue.kind === "saida" ? "check-out" : "check-in"}. Informe seus horários para receber.`;
  const until = moment(m, -termOf(me, "CONFIRM_UNTIL", m.role));
  const { decisao, stage } = me.denied || {};
  switch (me.status) {
    case "reservada": return canConfirm(m, me)
      ? `Confirme sua presença até ${until}. Sem isso, você perde o lugar${unconfirmedText(m, me)}.`
      : `Confirme sua presença a partir de ${confirmOpens(m, termOf(me, "CONFIRM_FROM", m.role))}, e até ${until}. Sem isso, você perde o lugar.`;
    case "confirmada":
      if (hoursUntil(m) < 0) return "A missão já começou. Faça o check-in ao chegar.";
      return canCheckIn(m, me) ? "O check-in está aberto. Faça quando chegar na loja." : `Presença confirmada. O check-in abre ${moment(m, -ruleOf(m, "CHECKIN_FROM"))}.`;
    case "presente": return `${me.in == null ? "Você está em missão." : `Entrada às ${hourAt(me.in)}.`} A missão termina ${moment(m, agreed(m, me))}.`;
    case "barrada": return { certa: `${decisao ? "A equipe conferiu" : "A loja confirmou"} que você veio. Não conta como falta.`, revisao: "A loja contou outra versão. O caso está em revisão." }[stage] || "Não deixaram você entrar. A loja vai responder, e isso não conta como falta.";
    default: return "Missão cumprida.";
  }
}

/** lost: missão que a pessoa perdeu por não confirmar, para explicar quando não há outra. */
export default function WorkerNow({ mission, me: current, lost, onLost, onOpen }) {
  const [sheet, setSheet] = useState(null);
  const { run, status: sending, problem } = useAction();
  const data = useDemo();
  const [settings] = useSettings(), { verificacao } = settings;
  // Enquanto a folha do código termina, o painel espera: a pessoa vê o ponto cair depois que ela sai.
  const held = useRef(current);
  if (sheet !== "in" && sheet !== "out") held.current = current;
  const me = held.current;
  const timer = useRef();
  useTick();
  useEffect(() => () => clearTimeout(timer.current), []);
  // Com missão, o leitor de QR Code já fica guardado no aparelho: na loja pode não haver internet.
  useEffect(() => { if (mission) canScan(); }, [!mission]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mission) {
    const wait = verificacao ? "a verificação" : pauseOf(data) ? "a suspensão" : ""; // sem poder reservar, "seu lugar está livre" seria mentira
    return (
      <section className={`${styles.panel} ${styles.free}`}>
        <div className={styles.copy}>
          <h2 className={styles.title}>{lost ? "O lugar foi liberado." : wait ? "Veja o que vem por aí." : "Seu lugar está livre."}</h2>
          <p className={styles.text}>{lost ? `${role(lost.role).name}, ${dayShort(lost.date).toLowerCase()}: faltou confirmar a presença até ${horas(lostTerm(lost, "CONFIRM_UNTIL"))} antes. Não conta como falta.` : wait ? `Salve as missões de que gostar e reserve quando ${wait} terminar.` : "Escolha uma missão que caiba no seu dia."}</p>
          <div className={styles.action}>
            <Button as={Link} href="/autonomo/missoes">Ver missões</Button>
            {lost && <button type="button" className={styles.more} onClick={onLost}>Ver o que aconteceu</button>}
          </div>
        </div>
        <Mark status="reservada" />
      </section>
    );
  }

  const issue = problemOf(mission, me), shirt = !issue && noShirt(mission, me, settings);
  const status = issue ? "problema" : me.status;
  const waiting = ["reservada", "confirmada"].includes(status) && hoursUntil(mission) > ruleOf(mission, "CHECKIN_FROM");
  const confirm = async () => {
    if (await run(() => act("confirmPresence", confirmPresence, mission.id))) notify("Presença confirmada. A loja já sabe.");
  };

  return (
    <div className={styles.box}>
    <section className={`${styles.panel} ${styles[status]}`} aria-label="Sua missão">
      <div className={styles.copy}>
        <p className={styles.when}><span>{dayName(mission.date)}, {fullTime(mission, me)}</span>{(status === "reservada" || status === "confirmada") && <Countdown mission={mission} />}</p>
        <h2 className={styles.title}>{role(mission.role).name}</h2>
        <p className={styles.where}>{mission.place}{mission.unit && `, ${mission.unit}`}{mission.address && status !== "finalizada" && <span>{mission.address}</span>}</p>
        <div key={status} className={styles.action}>
          {(!shirt || status === "reservada" || waiting) && <p className={styles.text}>{guide(mission, me, issue)}</p>}
          {!issue && <ExtraAsk mission={mission} me={me} />}
          {shirt && <p className={styles.text}><strong>Falta a camiseta.</strong> {settings.camiseta && settings.camiseta.estado !== "recusada" ? settings.camiseta.estado === "analise" ? "O check-in abre quando a nossa equipe aprovar a sua foto." : "O check-in abre quando a nossa equipe marcar que você recebeu a sua." : `Ela é obrigatória para o check-in. Peça a sua ou envie uma foto da que você já tem. ${shirtTerms(values)}`}</p>}
          <Problem problem={problem} onRetry={confirm} />
          {canConfirm(mission, me) && <Button status={sending} onClick={confirm}>Confirmar presença</Button>}
          {canCheckIn(mission, me) && !shirt && <Button onClick={() => setSheet("in")}>Fazer check-in</Button>}
          {shirt && <Button as={Link} href="/autonomo/camiseta" variant={canConfirm(mission, me) || waiting ? "secondary" : "primary"}>{settings.camiseta && settings.camiseta.estado !== "recusada" ? (settings.camiseta.estado === "analise" ? "Ver minha foto" : "Ver meu pedido") : "Resolver a camiseta"}</Button>}
          {status === "confirmada" && waiting && <Button href={mapUrl(mission)} target="_blank" rel="noopener">Como chegar<span className="sr-only"> (abre o mapa em outra aba)</span></Button>}
          {status === "presente" && <Button variant="secondary" onClick={() => setSheet(me.manual ? "horas" : "out")}>{me.manual ? "Encerrar missão" : "Fazer check-out"}</Button>}
          {status === "problema" && issue.stage && <Button onClick={onOpen}>Responder à loja</Button>}
          {status === "problema" && !issue.stage && <Button onClick={() => setSheet("horas")}>Informar horários</Button>}
          {status === "finalizada" && <MissionReceipt mission={mission} me={me} pix={pixOf(data, mission.id)} />}
        </div>
        {/* Fora do bloco que troca com a situação, para a folha terminar de sair. */}
        <div className={styles.extra}>
          {status === "presente" && <WhereLine mission={mission} />}
          <TellStore mission={mission} me={me} />
          {status !== "finalizada" && <button type="button" className={styles.more} onClick={onOpen}>Ver detalhes</button>}
          {!LIVE && waiting && <button type="button" className={styles.trial} onClick={() => demoArrive(mission.id)}>Demonstração: começar agora</button>}
          {!LIVE && status === "presente" && leftOf(mission, me) > ruleOf(mission, "TOLERANCE") && <button type="button" className={styles.trial} onClick={() => demoFinish(mission.id)}>Demonstração: passar o tempo</button>}
        </div>
      </div>
      {/* A avaliação tem o cartão dela: o recibo fica com a missão, e a pergunta não se mistura com os números. */}
      {status === "finalizada" && <div className={styles.rate}><StoreRating mission={mission} me={me} later /></div>}
      <Mark status={status} />
      {(sheet === "in" || sheet === "out") && <CodeSheet mission={mission} me={me} out={sheet === "out"} onNoCode={() => { timer.current = setTimeout(() => setSheet("horas"), SWAP); }} onClose={() => setSheet(null)} />}
      {sheet === "horas" && <IssueSheet mission={mission} kind={issue?.kind || (me.manual ? "entrada" : "saida")} onClose={() => setSheet(null)} />}
    </section>
    </div>
  );
}

function Mark({ status }) {
  const [x, y] = DOT[status] ?? DOT.problema;
  return (
    <svg viewBox="0 0 64 64" className={styles.mark} aria-hidden="true">
      <path key={status} className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
      <circle className={styles.dot} cx="32" cy="18" r="9" style={{ transform: `translate(${x}px, ${y}px)` }} />
    </svg>
  );
}
