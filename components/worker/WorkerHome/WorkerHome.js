"use client";
/**
 * WorkerHome: o dia da pessoa em uma tela. A ordem no código é a do celular;
 * em telas maiores a grade reposiciona os blocos.
 */
import { badge } from "@/lib/touch";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import HeadTools from "@/components/app/HeadTools/HeadTools";
import { Block, Empty, PageHead } from "@/components/app/Page/Page";
import MissionCard from "@/components/molecules/MissionCard/MissionCard";
import Segmented from "@/components/molecules/Segmented/Segmented";
import WorkerMission, { MissionGone } from "@/components/worker/WorkerMission/WorkerMission";
import NoPlace from "@/components/worker/NoPlace/NoPlace";
import FirstSteps from "@/components/app/FirstSteps/FirstSteps";
import PauseBar from "@/components/worker/WorkerPause/PauseBar";
import WorkerNow from "@/components/worker/WorkerNow/WorkerNow";
import WorkerTraining from "@/components/worker/WorkerTraining/WorkerTraining";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { byKm, bySoonest, dayShort, hoursUntil, pay, ruleOf } from "@/lib/missions";
import { extrasText, fullTime, lostSeat, noteOf, problemOf, reachable } from "@/components/worker/WorkerMission/say";
import { termOf } from "@/lib/booking";
import { asCard, available, isHidden, located, matches, needsMe, mineOf, notices, payWeeks, weekPlan } from "@/lib/worker";
import moneyOf from "@/components/worker/WorkerEarnings/money";
import KeySheet from "@/components/worker/WorkerEarnings/KeySheet";
import { Hidden, mask } from "@/components/worker/WorkerEarnings/parts";
import { AdvanceSheet } from "@/components/worker/WorkerEarnings/Sheets";
import { partOn } from "@/lib/parts";
import { communitySummary } from "@/services/community";
import { useRules } from "@/services/rules";
import Balance from "./Balance";
import { Care, Numbers, Pays, Shortcuts, Steps, Week } from "./Cards";
import Community from "./Community";
import { GoalSheet, NoticesSheet, SosSheet } from "./Sheets";
import Soon from "./Soon";
import styles from "./WorkerHome.module.css";

const ORDERS = [
  { id: "perto", name: "Mais perto", sort: byKm },
  { id: "valor", name: "Maior valor", sort: (a, b) => pay(b) - pay(a) || byKm(a, b) },
  { id: "cedo", name: "Mais cedo", sort: bySoonest },
];
const CARDS = 6;

export default function WorkerHome() {
  const data = useDemo();
  const [settings, save] = useSettings();
  const [hidden, setHidden] = useState(settings.ocultar);
  const [order, setOrder] = useState("perto");
  const [day, setDay] = useState(null);
  const [sheet, setSheet] = useState(null); // { id, ...dados }
  const nearRef = useRef(null);

  const { missions, worker } = data;
  const mine = mineOf(missions);
  // Quem está em missão vem primeiro; depois, a que tem hora para responder (check-in aberto ou presença a confirmar); depois, o que trava o pagamento.
  const pressing = ({ m, me }) => hoursUntil(m) <= ruleOf(m, "CHECKIN_FROM") || (me.status === "reservada" && hoursUntil(m) <= termOf(me, "CONFIRM_FROM", m.role));
  const clean = mine.filter(({ m, me }) => !problemOf(m, me));
  const ahead = clean.filter(({ m, me }) => ["reservada", "confirmada"].includes(me.status) && !m.canceled);
  const now = clean.find(({ me }) => me.status === "presente")
    || ahead.find(pressing)
    || mine.find(({ m, me }) => needsMe(problemOf(m, me)))
    || mine.find(({ me }) => me.status === "finalizada" && me.storeRating === undefined)
    || ahead.find(({ m, me }) => hoursUntil(m) <= termOf(me, "CONFIRM_FROM", m.role))
    || mine.find(({ me }) => me.status === "barrada" && me.denied?.on === data.day)
    || ahead[0];
  const lost = missions.filter(lostSeat).sort(bySoonest)[0];
  const open = available(missions).filter((m) => !isHidden(m, settings));
  const placed = located(open, settings);
  const fits = open.filter((m) => matches(m, settings, worker.trainings));
  const near = fits.filter((m) => !day || m.date === day).sort(ORDERS.find((o) => o.id === order).sort).slice(0, CARDS);
  const money = moneyOf(data, settings, partOn("antecipacao", useRules().values));
  const talk = communitySummary(settings);
  const news = notices(data, settings, [...fits].sort(byKm));
  const fresh = news.filter((n) => !settings.lidos.includes(n.id)).map((n) => n.id);
  useEffect(() => badge(fresh.length), [fresh.length]);
  const mission = sheet?.id === "missao" && missions.find((m) => m.id === sheet.mission);

  const openMission = (id) => setSheet({ id: "missao", mission: id });
  // Com o sino desligado, a lista traz só os obrigatórios: eles se somam aos já lidos, para os outros não voltarem como novos.
  const openNews = () => { setSheet({ id: "avisos", fresh }); const seen = news.map((n) => n.id); save("lidos", settings.canalApp ? seen : [...new Set([...settings.lidos, ...seen])]); };
  const turnOn = () => {
    const ids = notices(data, { ...settings, canalApp: true }, [...fits].sort(byKm)).map((n) => n.id);
    setSheet({ id: "avisos", fresh: ids.filter((id) => !settings.lidos.includes(id)) });
    save("canalApp", true);
    save("lidos", ids);
  };
  const train = (role, mission) => setSheet({ id: "treino", role, mission });
  // O cartão tem um aviso só: o que impede a reserva; sem isso, o que a loja oferece.
  const card = (m) => ({ ...asCard(m, worker.trainings, true), when: `${dayShort(m.date)}, ${fullTime(m)}`, note: (reachable(m, data, settings) && extrasText(m)) || noteOf(m, data, settings) });
  const close = () => setSheet(null);
  const pickDay = (d) => {
    setDay(d === day ? null : d);
    if (d !== day) nearRef.current.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <div>
      <PageHead title={`Oi, ${(settings.apelido || worker.name).trim().split(/\s+/)[0]}.`}>
        <HeadTools fresh={fresh.length} onNews={openNews} href="/autonomo/perfil" label="Seus dados e foto" name={settings.apelido || worker.name} photo={settings.foto} />
      </PageHead>
      <PauseBar data={data} />
      </div>

      <div className={`${styles.home} ${talk.ligada ? styles.talks : ""}`}>
        <div className={`${styles.now} ${now?.me.status === "finalizada" ? styles.done : ""}`}><WorkerNow key={now?.m.id || "livre"} mission={now?.m} me={now?.me} lost={lost} onLost={() => openMission(lost.id)} onOpen={() => openMission(now.m.id)} /></div>
        <div className={styles.money}>
          <Balance money={money} plan={weekPlan(data)} goal={settings.meta} pix={settings.pix} hidden={hidden} onHide={() => setHidden(!hidden)} onGoal={() => setSheet({ id: "meta" })} onAdvance={money.ready > 0 && money.canAdvance && !money.off ? () => setSheet({ id: "antecipar" }) : null} />
        </div>
        <div className={styles.quick}><Shortcuts onSos={() => setSheet({ id: "sos" })} /></div>
        <div className={styles.week}>
          <Week day={data.day} mine={mine} picked={day} jobsOn={(d) => fits.filter((m) => m.date === d).length} onMission={openMission} onDay={pickDay} />
          <Soon data={data} settings={settings} onMission={openMission} />
        </div>
        <div ref={nearRef} className={styles.near}>
          <Block title={day ? `Missões de ${dayShort(day).toLowerCase()}` : placed ? "Perto de você" : "Missões abertas"} action={day ? <button type="button" onClick={() => setDay(null)}>Todos os dias</button> : <Link href="/autonomo/missoes">Ver todas</Link>}>
            {near.length > 1 && <div className={styles.order}><Segmented label="Ordem das missões" options={ORDERS} value={order} onChange={setOrder} /></div>}
            {!placed && near.length > 0 && <NoPlace />}
            {near.length ? (
              <div key={`${order}${day}`} className={styles.cards}>{near.map((m) => <MissionCard key={m.id} mission={card(m)} onClick={() => openMission(m.id)} />)}</div>
            ) : day ? <Empty>Nenhuma missão aberta para você neste dia.</Empty>
              : open.length ? <Empty action={<Link href="/autonomo/missoes?filtros=1">Mudar preferências</Link>}>Nenhuma missão aberta combina com as suas preferências.</Empty>
                : <Empty>Nenhuma missão aberta agora. Novas missões aparecem aqui.</Empty>}
          </Block>
        </div>
        {talk.ligada && <div className={styles.talk}><Community talk={talk} /></div>}
        <div className={styles.steps}><Steps settings={settings} trainings={worker.trainings} onTrain={(id) => train(id)} /></div>
        <div className={styles.pays}><Pays weeks={payWeeks(data)} hidden={hidden} /></div>
        <div className={styles.numbers}>{worker.done ? <Numbers data={data} hidden={hidden} /> : <FirstSteps at={mine.length ? 1 : 0} />}</div>
        <div className={styles.care}><Care /></div>
      </div>

      {mission && <WorkerMission key={mission.id} mission={mission} missions={missions} trainings={worker.trainings} onTrain={(id) => train(id, mission.id)} onClose={close} />}
      {sheet?.id === "missao" && !mission && <MissionGone onClose={close} />}
      {sheet?.id === "treino" && <WorkerTraining roleId={sheet.role} onClose={() => (sheet.mission ? openMission(sheet.mission) : close())} />}
      {sheet?.id === "avisos" && <NoticesSheet area="autonomo" list={news} fresh={sheet.fresh} onTurnOn={settings.canalApp ? undefined : turnOn} onMission={openMission} onClose={close} />}
      {sheet?.id === "antecipar" && <Hidden.Provider value={hidden}><AdvanceSheet items={money.confirmed} pix={mask(settings.pix)} next={money.next.date} back="Voltar para o Início" onKey={() => setSheet({ id: "chave" })} onClose={close} /></Hidden.Provider>}
      {sheet?.id === "chave" && <KeySheet pix={settings.pix} next={money.next.date} onClose={close} />}
      {sheet?.id === "meta" && <GoalSheet value={settings.meta} onClose={close} />}
      {sheet?.id === "sos" && <SosSheet name={settings.contatoNome} phone={settings.contatoTelefone} onClose={close} />}
    </>
  );
}
