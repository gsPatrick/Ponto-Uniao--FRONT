"use client";
/**
 * Tudo sobre uma missão e o que dá para fazer nela. Vive em folha (celular) ou
 * em painel (computador). A ação fica presa no pé, sempre à vista.
 * onPick, quando existe, mostra outras missões da mesma loja.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import { docOf } from "@/components/app/ExtraDoc/docs";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import siteRoles from "@/components/site/SiteRoles/roles";
import Problem from "@/components/app/Problem/Problem";
import { SupportSheet } from "@/components/app/Settings/Sheets";
import HideSheet, { showStore } from "@/components/worker/HideStore/HideStore";
import Insurance, { covered } from "@/components/worker/Insurance/Insurance";
import MissionNeeds from "@/components/worker/MissionNeeds/MissionNeeds";
import MissionReceipt from "@/components/worker/MissionReceipt/MissionReceipt";
import StoreRating from "@/components/worker/StoreRating/StoreRating";
import { DeniedState, ExtraAsk, TellStore } from "@/components/worker/StoreTalk/StoreTalk";
import WorkerIssue from "@/components/worker/WorkerIssue/WorkerIssue";
import { canConfirm, extraAsked, fullTime, leftOf, lostSeat, mapUrl, moment, problemOf, unconfirmedText } from "@/components/worker/WorkerMission/say";
import useTick from "@/components/worker/WorkerMission/useTick";
import { courseName, trainingsNow } from "@/components/worker/WorkerTraining/WorkerTraining";
import { inPerson } from "@/lib/training";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { missionIcs } from "@/lib/calendar";
import download from "@/lib/download";
import { agreed, confirmOpens, dayName, dayShort, hoursUntil, km, pay, role, ruleOf, shortDate, spanText, time } from "@/lib/missions";
import { lostTerm, noShirtToBook, notOpenYet, opensText, rowLimit, rowText, termOf } from "@/lib/booking";
import { notify } from "@/lib/notify";
import { perkNames, remindersOf } from "@/lib/perks";
import { rulesNow } from "@/services/rules";
import { horas } from "@/lib/regras-texto/escrever";
import { classAt, saysClass } from "@/lib/classes";
import { brl, fit } from "@/lib/themes";
import { available, clashOf, earned, isHidden, lowRating, missingCourses, missingSeal, needsMe, pixOf, qualifies, reviewOf } from "@/lib/worker";
import { act } from "@/services/act";
import { cancelReservation, confirmPresence, ME, pauseOf, reserve, when } from "@/services/missions";
import { shirtTerms } from "@/lib/shirt";
import { useRules } from "@/services/rules";
import styles from "./MissionDetail.module.css";

const HOLD = 1000;
const SEATS = 6;
const MORE = 3;
export const STATUS = { reservada: "Reservada", confirmada: "Presença confirmada", presente: "Em andamento", finalizada: "Missão cumprida", falta: "Falta registrada", analise: "Em análise", barrada: "Entrada negada" };
const DENIED_NAME = { certa: "Entrada negada, sem falta", revisao: "Entrada em revisão" };
/** Situação em poucas palavras, contando os problemas de check-in e check-out. */
export function statusName(m, me) {
  if (m.canceled) return "Cancelada pela loja";
  const issue = problemOf(m, me);
  if (issue?.stage === "outro") return "Responda à loja";
  if (needsMe(issue)) return issue.kind === "saida" ? "Faltou o check-out" : "Faltou o check-in";
  if (extraAsked(m, me)) return "A loja pediu mais tempo";
  if (canConfirm(m, me)) return "Confirme sua presença";
  if (me.status === "barrada") return DENIED_NAME[me.denied?.stage] || STATUS.barrada;
  if (me.status === "finalizada" && me.hoursOk) return "Horas confirmadas";
  return STATUS[me.status];
}

/** Valor e desenho. Fica fora do detalhe para os pontos se rearrumarem ao trocar de missão. */
export function MissionHero({ mission, total, text }) {
  const me = mission.people.find((p) => p.id === ME);
  const done = ["finalizada", "analise"].includes(me?.status);
  const value = total ?? (done ? earned(mission, me) : agreed(mission, me) * mission.rate);
  const missed = ["falta", "barrada"].includes(me?.status);
  const about = missed ? "Valor que estava combinado" : `${spanText(value / mission.rate)}, ${brl(mission.rate)} por hora${mission.bonus > 0 ? `. Já com adicional de ${mission.bonus}%` : ""}`;
  return (
  <div className={styles.hero}>
    <p className={styles.pay} style={fit(value)}><Counter value={value} duration={500} /><span>{text || about}</span></p>
    <RoleArt role={mission.role} className={styles.art} />
  </div>
  );
}

const trainWord = (id) => (inPerson(trainingsNow().find((t) => t.id === id)) ? "Ver treinamento" : "Fazer curso");
/** Por que não dá para reservar agora, quando faltam requisitos, e o próximo passo: o curso ou a conquista. */
function Missing({ mission, data, onTrain }) {
  const courses = missingCourses(mission, data.worker.trainings);
  const [next] = courses;
  const seal = missingSeal(mission, data);
  return (
    <>
      <p className={styles.remind}>{next
        ? `Para reservar, faça ${courses.length === 1 ? "o curso" : `os ${courses.length} cursos`} que esta missão pede.${seal || lowRating(mission, data) ? " Falta mais do que o curso: veja acima." : ""}`
        : "Ainda não dá para reservar: falta o que esta missão pede. Veja acima o que você já tem."}</p>
      {next && <Button full className={styles.wrap} onClick={() => onTrain(next)}>{trainWord(next)}: {courseName(next)}</Button>}
      {!next && seal && <Button full variant="secondary" as={Link} href="/autonomo/perfil#especiais">Ver como conseguir</Button>}
    </>
  );
}

/** Está com a equipe: diz o quê, sem parecer falha, e onde acompanhar. */
function InReview({ review, mission, data, onTrain, onHelp }) {
  if (review.kind === "conta") return (
    <>
      <p className={styles.state}><BrandMark state="loading" />Sua conta está em verificação</p>
      <p className={styles.remind}>Por enquanto não dá para reservar. Se uma reserva sua for cancelada, você recebe um aviso.</p>
      <Button full variant="secondary" onClick={onHelp}>Falar com o suporte</Button>
    </>
  );
  const [next] = missingCourses(mission, data.worker.trainings);
  const doc = review.kind === "documento";
  return (
    <>
      <p className={styles.state}><BrandMark state={review.refused ? "empty" : "loading"} />{doc ? `${docOf("autonomo", review.id).name} ${review.refused ? "precisa de outro envio" : "em análise"}` : "Carteira de trabalho em análise"}</p>
      <p className={styles.remind}>{!doc ? `A resposta sai até ${shortDate(review.ate)}. Se ela for aceita, você reserva sem fazer o curso.`
        : review.refused ? "Depois da aprovação, você volta a reservar. As reservas que você já fez continuam, a não ser que você receba um aviso de cancelamento."
          : "Recebemos o seu envio. Quando for aprovado, você volta a reservar. As reservas que você já fez continuam, a não ser que você receba um aviso de cancelamento."}</p>
      {doc ? <Button full variant={review.refused ? "primary" : "secondary"} as={Link} href="/autonomo/documentos">{review.refused ? "Enviar de novo" : "Ver documentos"}</Button>
        : <Button full variant="secondary" className={styles.wrap} onClick={() => onTrain(next)}>{trainWord(next)}: {courseName(next)}</Button>}
    </>
  );
}

/** Falta a camiseta: diz o passo que falta e leva até ele. */
function NoShirt({ order }) {
  const { values } = useRules();
  const waits = order && order.estado !== "recusada";
  return (
    <>
      <p className={styles.remind}>{!waits ? `Para reservar, você precisa da camiseta. Peça a sua ou envie uma foto da que você já tem. ${shirtTerms(values)}`
        : order.estado === "analise" ? "A foto da sua camiseta está em análise. Quando for aprovada, você já pode reservar." : "A sua camiseta já foi pedida. Quando você receber, já pode reservar."}</p>
      <Button full variant={waits ? "secondary" : "primary"} as={Link} href="/autonomo/camiseta">{!waits ? "Resolver a camiseta" : order.estado === "analise" ? "Ver minha foto" : "Ver meu pedido"}</Button>
    </>
  );
}

/** Lotada: um toque pede para ser avisada quando abrir lugar. */
function Waitlist({ id }) {
  const [{ aviseMe, canalApp }, save] = useSettings();
  const on = aviseMe.includes(id);
  const { run, status, problem } = useAction();
  const toggle = async () => { if (await run(() => act("askNotice", save, "aviseMe", on ? aviseMe.filter((x) => x !== id) : [...aviseMe, id]))) notify(on ? "Aviso desligado." : "Avisamos se abrir um lugar."); };
  return (
    <>
      <p className={styles.remind}>{on ? "Se abrir um lugar, o aviso aparece no sino do Início. O lugar é de quem reservar primeiro." : "Os lugares desta missão acabaram."}{on && !canalApp && <> Seus avisos no aplicativo estão desligados. <Link href="/autonomo/configuracoes?topico=avisos">Ligar avisos</Link></>}</p>
      <Problem problem={problem} onRetry={toggle} />
      <Button full variant={on ? "quiet" : "primary"} status={status} onClick={toggle}><Icon name="bell" />{on ? "Não avisar mais" : "Avise-me se abrir"}</Button>
    </>
  );
}

function ConfirmPresence({ mission, me }) {
  const { run, status, problem } = useAction();
  const confirm = async () => { if (await run(() => act("confirmPresence", confirmPresence, mission.id))) notify("Presença confirmada. A loja já sabe."); };
  return (
    <>
      <p className={styles.remind}>Confirme até {moment(mission, -termOf(me, "CONFIRM_UNTIL", mission.role))}. Sem isso, você perde o lugar{unconfirmedText(mission, me)}. Não conta como falta.</p>
      <Problem problem={problem} onRetry={confirm} />
      <Button full status={status} onClick={confirm}>Confirmar presença</Button>
    </>
  );
}

/** onAct roda logo antes de reservar ou cancelar; onDone, depois: a folha fecha, o painel se atualiza. */
export default function MissionDetail({ mission, missions, saved, onSave, onTrain, onAct, onDone, onPick }) {
  const data = useDemo();
  const [settings] = useSettings();
  useTick();
  // Quem acabou de reservar vê o gesto terminar antes de a tela mudar; quem cancelou, a folha fechar.
  const live = mission.people.find((p) => p.id === ME);
  const [first] = useState(live);
  const last = useRef(first);
  if (first && live) last.current = live;
  const lost = lostSeat(mission);
  const mine = first && !(lost && !live) ? last.current : undefined;
  const [asking, setAsking] = useState(false);
  const { run, status, problem, clear } = useAction();
  const [sheet, setSheet] = useState("");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const r = role(mission.role);
  const left = hoursUntil(mission);
  const clash = !mine && clashOf(mission, missions);
  const lesson = !mine && classAt(mission, settings.turmas);
  const term = (key) => termOf(mine, key, mission.role); // as da reserva; sem reserva, as de agora
  const checkin = ruleOf(mission, "CHECKIN_FROM");
  const [seen, setSeen] = useState(() => rulesNow().version); // a regra que a pessoa leu nesta tela
  const late = left < term("CANCEL_UNTIL");
  const taken = mission.people.length;
  const full = !mine && taken >= mission.seats && !live;
  const issue = problemOf(mission, mine);
  const over = mission.canceled || ["finalizada", "falta", "barrada"].includes(mine?.status);
  const hiddenStore = isHidden(mission, settings);
  const more = onPick && !hiddenStore ? available(missions).filter((m) => m.id !== mission.id && m.place === mission.place && m.unit === mission.unit).slice(0, MORE) : [];
  const pause = pauseOf(data);
  const refused = !mine && mission.barred?.includes(ME);
  const gone = !mine && !live && left <= 0; // já começou
  const fit = qualifies(mission, data);
  const early = !mine && notOpenYet(mission); // ainda não abriu para reservar
  const row = !mine && !early && !clash && rowLimit(mission, missions, ME);
  const review = !mine && reviewOf(mission, data, settings);
  const bare = !mine && noShirtToBook(mission, settings); // sem a camiseta, não reserva
  const free = !pause && !review && !bare && !early && !row && !mine && !full && !refused && !gone && fit && !clash && !lesson && !mission.canceled;
  const active = mine && !issue && ["reservada", "confirmada"].includes(mine.status) && !mission.canceled;
  const booked = missions.some((m) => m.place === mission.place && !m.canceled && m.people.some((p) => p.id === ME && ["reservada", "confirmada", "presente"].includes(p.status)));

  const cancel = async () => {
    if (!(await run(() => act("cancelReservation", (id) => { onAct?.(); cancelReservation(id); }, mission.id)))) return;
    notify("Reserva cancelada.");
    onDone();
  };
  const book = async () => {
    if (!(await run(() => act("reserve", (id) => { setSeen(rulesNow().version); reserve(id, seen, onAct); }, mission.id)))) return false;
    // Reservou perto da hora: a presença já nasce confirmada.
    notify(left < rulesNow().values.CONFIRM_FROM ? "Reservada, com presença confirmada." : "Reservada. Esse lugar é seu.");
    timer.current = setTimeout(onDone, HOLD);
  };

  const facts = (
    <ul className={styles.facts}>
      <li><Icon name="clock" /><span>{dayName(mission.date)}, {fullTime(mission, mine)}</span></li>
      <li><Icon name="pin" /><span>{mission.place}{mission.unit && `, ${mission.unit}`}{mission.address && <><br />{mission.address}</>}<br />{km(mission.km)}</span></li>
      {mission.perks?.length > 0 && <li><Icon name="gift" /><span>A loja oferece: {perkNames(mission).join(", ")}</span></li>}
    </ul>
  );
  // Com problema, a tela mostra só o que resolve: sem outras missões nem passo a passo.
  if (issue) return <div className={styles.root}>{facts}<WorkerIssue mission={mission} issue={issue} onAct={onAct} onDone={onDone} /></div>;

  return (
    <div className={styles.root}>
      {facts}
      {lost && !mine && <p className={styles.remind}><strong>Você perdeu este lugar.</strong> Faltou confirmar a presença até {horas(lostTerm(mission, "CONFIRM_UNTIL"))} antes, e ele foi liberado. {lostTerm(mission, "PAUSE_UNCONFIRMED") > 0 ? "Suas reservas ficam suspensas por um tempo, mas não conta" : "Não conta"} como falta.{free && " Ainda há lugar: você pode reservar de novo."}</p>}
      {mine && !mission.canceled && <ExtraAsk mission={mission} me={mine} />}
      {(mine?.status === "barrada" || (mine?.status === "falta" && mine.denied?.decisao)) && <DeniedState mission={mission} me={mine} />}
      {mine?.status === "finalizada" && <MissionReceipt mission={mission} me={live || mine} pix={pixOf(data, mission.id)} />}
      {mine?.status === "finalizada" && !mission.canceled && (
        <div className={styles.about}><h3>Como foi nesta loja?</h3><StoreRating mission={mission} me={live || mine} /></div>
      )}
      {!over && (
        <div className={styles.seats}>
          <span className={styles.marks} aria-hidden="true">{Array.from({ length: Math.min(SEATS, mission.seats) }, (_, i) => <BrandMark key={`${i}-${i < taken}`} state={i < taken ? "join" : "empty"} />)}</span>
          <span>{taken} de {mission.seats} {mission.seats === 1 ? "lugar ocupado" : "lugares ocupados"}</span>
        </div>
      )}
      {!over && !mine && <MissionNeeds mission={mission} data={data} />}
      <div className={styles.about}>
        <h3>{over ? "Sobre a missão" : "O que você vai fazer"}</h3>
        <p>{r.text || siteRoles.find((s) => s.id === r.id)?.text}</p>
        {mission.notes && <p>{mission.notes}</p>}
      </div>
      {!over && remindersOf(mission).length > 0 && (
        <div className={styles.about}>
          <h3>Antes de ir</h3>
          <ul className={styles.facts}>{remindersOf(mission).map(([id, t]) => <li key={id}><Icon name={{ transporte: "pin", camiseta: "shirt", epi: "shield" }[id] || "check"} /><span>{t}</span></li>)}</ul>
        </div>
      )}

      {mine && <TellStore mission={mission} me={mine} onDenied={onAct} />}
      <div className={styles.acts}>
        {onSave && !mine && !gone && <button type="button" aria-pressed={saved} onClick={onSave}><Icon name="save" />{saved ? "Salva" : "Salvar"}</button>}
        {active && <button type="button" onClick={() => download(`missao-${mission.date}.ics`, missionIcs(mission), "text/calendar;charset=utf-8")}><Icon name="calendar" />Pôr na agenda</button>}
        {!over && <a href={mapUrl(mission)} target="_blank" rel="noopener"><Icon name="pin" /><span>Como chegar<span className="sr-only"> (abre o mapa em outra aba)</span></span></a>}
        {mine && <button type="button" onClick={() => setSheet("problema")}><Icon name="help" />Relatar problema</button>}
        {mine && !mission.canceled && mine.status !== "falta" && covered(mission) && <button type="button" onClick={() => setSheet("seguro")}><Icon name="shield" />Seguro de acidentes</button>}
        {(!mine || over) && (hiddenStore
          ? <button type="button" onClick={() => showStore(mission)}><Icon name="eye" />Voltar a ver a loja</button>
          : <button type="button" onClick={() => setSheet("loja")}><Icon name="block" />Não ver esta loja</button>)}
      </div>

      {!over && (
        <div className={styles.about}>
          <h3>Do check-in ao Pix</h3>
          <ol className={styles.steps}>
            {mine?.status !== "confirmada" && mine?.status !== "presente" && left > term("CONFIRM_FROM") && <li>Confirme sua presença a partir de {confirmOpens(mission, term("CONFIRM_FROM"))}, e até {moment(mission, -term("CONFIRM_UNTIL"))}. Sem isso, você perde o lugar.</li>}
            {mine?.status !== "presente" && <li>{left > checkin ? `O check-in abre ${moment(mission, -checkin)}, no Início.` : "O check-in está aberto, no Início."} Peça o código à loja.</li>}
            <li>Faça o check-out {moment(mission, agreed(mission, mine))}. Quem sai antes recebe pelos minutos trabalhados.</li>
            <li>A loja confirma as horas e o valor entra no próximo repasse.</li>
          </ol>
        </div>
      )}
      {more.length > 0 && (
        <div className={styles.about}>
          <h3>Mais missões nesta loja</h3>
          <ul className={styles.more}>{more.map((m) => <li key={m.id}><button type="button" onClick={() => onPick(m)}><RoleArt role={m.role} /><span><strong>{role(m.role).name}</strong>{dayShort(m.date)}, {time(m)}</span><b>{brl(pay(m))}</b></button></li>)}</ul>
        </div>
      )}
      {free && <p className={styles.remind}>Você trabalha por conta própria: cuide da sua segurança, do deslocamento e dos impostos. <a href="/conta-propria" target="_blank" rel="noopener">Saiba mais<span className="sr-only"> (abre em outra aba)</span></a></p>}

      <div className={styles.foot}>
        <Problem problem={problem} onRetry={asking ? cancel : undefined} />
        {mission.canceled ? <p className={styles.remind}>A loja cancelou esta missão.{mine && " Não conta como falta."}</p>
          : mine ? (
            <>
              <p className={styles.state}><BrandMark state={["falta", "barrada"].includes(mine.status) ? "empty" : "join"} />{statusName(mission, mine)}</p>
              {mine.status === "falta" && (pause?.mission === mission.id ? (
                <>
                  <p className={styles.remind}>{!mine.denied?.decisao && "A loja registrou que você não foi. "}Suas reservas estão suspensas até {when(pause)}.</p>
                  <Button full as={Link} href="/autonomo/pausa">{pause.appeal || pause.denied ? "Ver justificativa" : "Ver e justificar"}</Button>
                </>
              ) : !mine.denied?.decisao && <p className={styles.remind}>A loja registrou que você não foi. Se não foi isso, toque em Relatar problema.</p>)}
              {canConfirm(mission, mine) && <ConfirmPresence mission={mission} me={mine} />}
              {active && (late
                ? leftOf(mission, mine) > 0 && <p className={styles.remind}>{left > 0 ? `Faltam menos de ${horas(term("CANCEL_UNTIL"))}` : "A missão já começou"}, então não dá mais para cancelar por aqui. Se algo aconteceu, avise a loja.</p>
                : asking ? (
                  <div className={styles.ask}>
                    <p>Cancelar esta reserva? O lugar fica livre para outra pessoa.</p>
                    <Button variant="secondary" status={status} onClick={cancel}>Sim, cancelar</Button>
                    <Button variant="quiet" onClick={() => { clear(); setAsking(false); }}>Manter reserva</Button>
                  </div>
                ) : <Button variant="quiet" full onClick={() => setAsking(true)}>Cancelar reserva</Button>)}
            </>
          ) : gone ? <p className={styles.remind}>Esta missão já começou. Veja outras missões abertas.</p>
            : refused ? <p className={styles.remind}>Esta empresa não está recebendo reservas suas. Há missões em outras lojas.</p>
            : early ? <p className={styles.remind}>{opensText(mission)}{onSave && !saved && " Salve para achar fácil depois."}</p>
            : full ? <Waitlist id={mission.id} />
            : pause ? (
              <>
                <p className={styles.remind}>Suas reservas estão suspensas até {when(pause)}. Você pode salvar esta missão para depois.</p>
                <Button full variant="secondary" as={Link} href="/autonomo/pausa">Ver motivo</Button>
              </>
            )
            : review ? <InReview review={review} mission={mission} data={data} onTrain={onTrain} onHelp={() => setSheet("suporte")} />
            : bare ? <NoShirt order={settings.camiseta} />
            : !fit ? <Missing mission={mission} data={data} onTrain={onTrain} />
            : clash ? <p className={styles.remind}>Você já tem uma missão neste horário: {role(clash.role).name}, {fullTime(clash)}.</p>
            : lesson ? <p className={styles.remind}>Você tem uma turma neste horário: {saysClass(lesson)}. Para reservar, cancele a inscrição.</p>
            : row ? <p className={styles.remind}>{rowText(row)}</p>
              : (
                <>
                  <SlideToReserve net onComplete={book} />
                  {!late && <p className={styles.small}>Dá para cancelar até {horas(term("CANCEL_UNTIL"))} antes.</p>}
                </>
              )}
      </div>
      {sheet === "problema" && <SupportSheet kind="problema" where={`${r.name}, ${mission.place}. ${dayShort(mission.date)}`} onClose={() => setSheet("")} />}
      {sheet === "suporte" && <SupportSheet kind="suporte" onClose={() => setSheet("")} />}
      {sheet === "seguro" && <Insurance mission={mission} onClose={() => setSheet("")} />}
      {sheet === "loja" && <HideSheet mission={mission} waits={missions.filter((m) => m.place === mission.place).map((m) => m.id)} booked={booked} onHide={onDone} onClose={() => setSheet("")} />}
    </div>
  );
}
