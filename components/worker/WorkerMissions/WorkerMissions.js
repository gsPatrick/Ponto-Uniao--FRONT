"use client";
/**
 * WorkerMissions: achar, salvar e acompanhar missões.
 *
 * Computador: lista de um lado; do outro, os detalhes na altura toda da tela.
 * Celular:    a lista ocupa a tela e os detalhes abrem em folha.
 */
import useTick from "@/components/worker/WorkerMission/useTick";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import { Block, Empty, PageHead, Row, Rows } from "@/components/app/Page/Page";
import DayStrip from "@/components/molecules/DayStrip/DayStrip";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import MissionDetail, { MissionHero, statusName } from "@/components/worker/MissionDetail/MissionDetail";
import MissionTile from "@/components/worker/MissionTile/MissionTile";
import PauseBar from "@/components/worker/WorkerPause/PauseBar";
import WorkerMission, { MissionGone } from "@/components/worker/WorkerMission/WorkerMission";
import NoMissions from "@/components/worker/NoMissions/NoMissions";
import NoPlace from "@/components/worker/NoPlace/NoPlace";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import FirstSteps from "@/components/app/FirstSteps/FirstSteps";
import WorkerTraining from "@/components/worker/WorkerTraining/WorkerTraining";
import Counter from "@/components/atoms/Counter/Counter";
import useDemo from "@/hooks/useDemo";
import useGlide from "@/hooks/useGlide";
import useMedia from "@/hooks/useMedia";
import useSettings from "@/hooks/useSettings";
import { NO_FILTERS, activeFilters } from "@/lib/filters";
import { addDays, agreed, byKm, bySoonest, dayName, dayShort, pay, role } from "@/lib/missions";
import { bookingRules, lostTerm } from "@/lib/booking";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { newestFirst, available, earned, finds, fullOnes, isHidden, located, matches, mineOf, received, upcoming } from "@/lib/worker";
import { saveSettings } from "@/services/settings";
import { lostSeat, noteOf, problemOf, sumText, urgent } from "@/components/worker/WorkerMission/say";
import { firstDay, myDays } from "@/lib/myDays";
import { myClasses } from "@/lib/classes";
import Filters from "./Filters";
import MyCalendar from "./MyCalendar";
import styles from "./WorkerMissions.module.css";

const PAGE = 12; // fecha linhas de 1, 2, 3 ou 4 cartões
const DONE = 8;
const FEW = 3;
const HINTS = 8; // a grade mostra 4, 6 ou 8, para fechar a linha
const ORDERS = [
  { id: "perto", name: "Mais perto", sort: byKm },
  { id: "valor", name: "Maior valor", sort: (a, b) => pay(b) - pay(a) || byKm(a, b) },
  { id: "cedo", name: "Mais cedo", sort: bySoonest },
];
const jobs = (n) => `${n || "Nenhuma"} ${n > 1 ? "missões" : "missão"}`;

export default function WorkerMissions() {
  const data = useDemo();
  const [settings, save] = useSettings();
  const split = useMedia("(min-width: 1180px)");
  const params = useSearchParams(); // ?aba=minhas, ?busca=Caixa e ?filtros=1 abrem a tela já no ponto certo
  useTick(); // "Começa em" anda com a tela parada
  const [tab, setTab] = useState(["minhas", "salvas"].includes(params.get("aba")) ? params.get("aba") : "abertas");
  const [query, setQuery] = useState(params.get("busca") || "");
  const [day, setDay] = useState(null);
  const [mineDay, setMineDay] = useState(null); // o dia tocado no calendário de Minhas
  const [order, setOrder] = useState("perto");
  const [picked, setPicked] = useState(params.get("missao"));
  const [kept, setKept] = useState(params.get("missao")); // veio de um aviso ou acabou de reservar ou cancelar: fica no painel mesmo fora da lista
  const [round, setRound] = useState(0); // remonta o painel depois de reservar ou cancelar
  const [sheet, setSheet] = useState(params.get("filtros") ? "filtros" : params.get("missao") ? "missao" : null);
  const side = useRef(null);
  const tiles = useGlide();

  const { missions, worker } = data;
  const { trainings } = worker;
  const sort = ORDERS.find((o) => o.id === order).sort;
  const seen = (m) => !isHidden(m, settings); // lojas que a pessoa não quer ver
  const open = available(missions).filter(seen);
  const full = fullOnes(missions).filter(seen);
  const placed = located([...open, ...full], settings);
  const nearest = placed ? "Mais perto de você" : "Missões abertas";
  const search = (list) => (query.trim() ? list.filter((m) => finds(m, query.trim())) : list);
  const fits = search(open.filter((m) => matches(m, settings, trainings)));
  const packed = search(full.filter((m) => matches(m, settings, trainings))).filter((m) => !day || m.date === day).sort(bySoonest);
  const mine = mineOf(missions);
  const troubled = mine.filter(({ m, me }) => problemOf(m, me));
  const todo = mine.filter(({ m, me }) => urgent(m, me));
  const denied = mine.filter(({ m, me }) => me.status === "barrada" && !m.canceled);
  const checking = [...troubled.filter((x) => !todo.includes(x)), ...denied.filter(({ me }) => me.denied?.stage !== "certa")];
  const coming = mine.filter(({ m, me }) => !m.canceled && !problemOf(m, me) && ["presente", "confirmada", "reservada"].includes(me.status));
  const next = coming.filter((x) => !todo.includes(x));
  const busy = todo.length + next.length;
  const dates = coming.length ? coming : todo, calDay = mineDay ?? firstDay(next.length ? next : dates, data.day), others = next.filter(({ m }) => m.date !== calDay);
  const lost = missions.filter(lostSeat).sort(bySoonest);
  const got = received(data).flatMap((p) => p.items);
  const closing = mine.filter((x) => !checking.includes(x)).filter(({ m, me }) => (m.canceled || ["finalizada", "falta", "barrada"].includes(me.status)) && !got.some((i) => i.id === m.id));
  const calendar = myDays({ mine, paid: got, classes: myClasses(settings.turmas) });
  const unsure = closing.filter(({ m, me }) => !m.canceled && me.status === "finalizada" && !me.hoursOk);
  const ended = newestFirst(closing.filter((x) => !unsure.includes(x)));
  // A salva fica à vista mesmo antes de abrir, ou se bater com outra reserva: o cartão diz por quê.
  const saved = upcoming(missions).filter(seen).filter((m) => settings.salvas.includes(m.id)).sort(bySoonest);
  const history = [...got].sort((a, b) => b.date.localeCompare(a.date));
  const filters = activeFilters(settings);

  const hints = [...open].sort(byKm).slice(0, HINTS);
  const lists = {
    abertas: fits.filter((m) => !day || m.date === day).sort(sort),
    minhas: [...[...todo, ...next].map(({ m }) => m), ...lost, ...[...checking, ...closing].map(({ m }) => m), ...(busy < FEW ? hints : [])],
    salvas: saved.length ? saved : hints, // nada salvo: sugere as mais perto
  };
  const list = lists[tab];
  const emptyDay = day && !query.trim() && !settings.bloqueados.includes(day) && !open.some((m) => m.date === day); // o dia está vazio de verdade, e não por filtro
  const inView = tab === "abertas" ? [...list, ...packed] : list;
  // No computador sempre há uma missão aberta ao lado: a escolhida ou a primeira.
  const chosen = missions.find((m) => m.id === picked);
  const shown = split ? (chosen && (inView.includes(chosen) || kept === picked) ? chosen : inView[0]) : null;
  // Vai até o dia da regra de agora, ou mais longe se uma missão publicada antes já abriu.
  const until = open.reduce((d, m) => (m.date > d ? m.date : d), addDays(data.day, bookingRules().ahead));
  const days = [];
  for (let d = data.day; d <= until; d = addDays(d, 1)) days.push(d);

  // Trocar de missão leva o painel de volta ao começo.
  useEffect(() => { side.current?.scrollTo({ top: 0 }); }, [shown?.id]);

  const go = (id) => { setTab(id); setPicked(null); setKept(null); };
  // O endereço troca com a tela já aberta (guia, aviso): a aba acompanha.
  const askedTab = params.get("aba"), was = useRef(askedTab);
  useEffect(() => { if (was.current !== askedTab) { was.current = askedTab; go(["minhas", "salvas"].includes(askedTab) ? askedTab : "abertas"); } }, [askedTab]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (m) => { setKept(null); setPicked(m.id); if (!split) setSheet("missao"); };
  const close = () => setSheet(null);
  const isSaved = (m) => settings.salvas.includes(m.id);
  const toggle = (m) => {
    save("salvas", isSaved(m) ? settings.salvas.filter((id) => id !== m.id) : [...settings.salvas, m.id]);
    notify(isSaved(m) ? "Tirada dos salvos." : "Salva para depois.");
  };
  const detail = (m) => ({ mission: m, missions, trainings, saved: isSaved(m), onSave: () => toggle(m), onAct: () => { setPicked(m.id); setKept(m.id); }, onTrain: (id) => { setPicked(m.id); setSheet({ train: id }); } });
  const tile = (m, extra) => (
    <li key={m.id} data-id={m.id}><MissionTile mission={m} active={shown?.id === m.id} onOpen={() => pick(m)} {...extra} /></li>
  );
  const openTile = (m) => tile(m, { note: noteOf(m, data, settings), saved: isSaved(m), onSave: () => toggle(m) });
  const mineTile = ({ m, me }) => tile(m, { me, status: statusName(m, me), value: ["finalizada", "analise"].includes(me.status) ? earned(m, me) : agreed(m, me) * m.rate });
  const mineList = (items, label) => <Paged items={items} size={PAGE} label={`Páginas, ${label}`} onTurn={([x]) => split && setPicked(x.m.id)}>{(part, page) => <ul key={page} className={styles.tiles}>{part.map(mineTile)}</ul>}</Paged>;
  const free = (d) => fits.filter((m) => m.date === d).length;
  const total = coming.reduce((t, { m, me }) => t + agreed(m, me) * m.rate, 0);
  const hours = coming.reduce((t, { m, me }) => t + agreed(m, me), 0);

  const TABS = [
    { id: "abertas", name: "Abertas" },
    { id: "minhas", name: busy ? `Minhas (${busy})` : "Minhas" },
    { id: "salvas", name: saved.length ? `Salvas (${saved.length})` : "Salvas" },
  ];

  return (
    <div className={`${styles.screen} ${shown ? styles.split : ""}`}>
      <div className={styles.list}>
        <div><PageHead title="Missões" /><PauseBar data={data} /></div>
        <div className={styles.tools}>
          <div className={styles.tabs}><Segmented label="Quais missões" options={TABS} value={tab} onChange={go} /></div>
          {tab === "abertas" && (
            <>
              <label className={styles.search}><Icon name="search" /><span className="sr-only">Buscar por função, loja ou bairro</span>
                <input type="search" placeholder="Função, loja ou bairro" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
              <button type="button" className={styles.filter} aria-label={filters.length ? `Filtros, ${filters.length} ligados` : "Filtros"} onClick={() => setSheet("filtros")}>
                <Icon name="filter" size={22} /><span className={styles.word}>Filtros</span>{filters.length > 0 && <span key={filters.length} className={styles.badge}>{filters.length}</span>}
              </button>
            </>
          )}
        </div>

        <div key={tab} data-guia="lista" className={styles.main}>
          {tab === "abertas" && (
            <>
              <div className={styles.days}>
                <DayStrip label="Escolha o dia" days={days} selected={day} on={coming.map(({ m }) => m.date)} hint={(d) => jobs(free(d))} tag={(d) => (free(d) ? jobs(free(d)) : "Nenhuma")} dim={(d) => !free(d)} onPick={(d) => { setDay(d === day ? null : d); setPicked(null); }} />
              </div>
              {filters.length > 0 && (
                <ul className={styles.active} aria-label="Filtros ligados">
                  {filters.map((f) => <li key={f.key}><button type="button" onClick={() => saveSettings(f.off)}>{f.name}<Icon name="close" size={16} /><span className="sr-only">, desligar</span></button></li>)}
                  <li><button type="button" className={styles.link} onClick={() => saveSettings(NO_FILTERS)}>Limpar</button></li>
                </ul>
              )}
              <div className={styles.bar}>
                <h2 aria-live="polite">{jobs(list.length)}{day && <span> em {dayShort(day).toLowerCase()}</span>}</h2>
                {day && <button type="button" className={styles.link} onClick={() => setDay(null)}>Todos os dias</button>}
                {fits.length > 0 && !emptyDay && <div className={styles.order}><Segmented label="Ordem das missões" options={ORDERS} value={order} onChange={setOrder} /></div>}
              </div>
              {!placed && list.length > 0 && <NoPlace />}
              {list.length ? <Paged items={list} size={PAGE} more reset={`${day}${order}${query}${JSON.stringify(filters.map((f) => f.name))}`}>{(part, page) => <ul ref={tiles} key={`${day}${page}`} className={styles.tiles}>{part.map(openTile)}</ul>}</Paged> : !open.length && !query.trim() ? (
                settings.lojasBloqueadas.length > 0
                  ? <Blank title="Nenhuma missão aberta agora." text="Você escolheu não ver algumas lojas. As missões delas ficam escondidas."><Button onClick={() => setSheet("filtros")}>Rever lojas</Button></Blank>
                  : <NoMissions full={full.length}><Link className={styles.link} href="/autonomo/configuracoes?topico=avisos">Escolher avisos</Link></NoMissions>
              ) : emptyDay ? (
                <NoMissions day full={full.filter((m) => m.date === day).length}><Link className={styles.link} href="/autonomo/configuracoes?topico=avisos">Escolher avisos</Link></NoMissions>
              ) : (
                <Empty action={query.trim() ? <button type="button" className={styles.link} onClick={() => setQuery("")}>Limpar busca</button>
                  : day ? <button type="button" className={styles.link} onClick={() => setDay(null)}>Ver todos os dias</button>
                    : filters.length > 0 && <button type="button" className={styles.link} onClick={() => saveSettings(NO_FILTERS)}>Limpar filtros</button>}>
                  {query.trim() ? `Nada encontrado para “${query.trim()}”.` : day && settings.bloqueados.includes(day) ? <>Você marcou este dia como indisponível. <Link href="/autonomo/perfil?aba=agenda">Abrir agenda</Link></> : day ? "Nenhuma missão para você neste dia." : filters.length ? "Nenhuma missão combina com os seus filtros." : "Nenhuma missão aberta agora. Novas missões aparecem aqui."}
                </Empty>
              )}
              {packed.length > 0 && <Block title={`Lotadas (${packed.length})`}><p className={styles.why}>Abra uma missão e peça para avisar se um lugar ficar livre.</p>
                <Paged items={packed} size={PAGE} label="Páginas das lotadas" reset={`${day}${query}`}>{(part, page) => <ul key={page} className={styles.tiles}>{part.map(openTile)}</ul>}</Paged></Block>}
            </>
          )}

          {tab === "minhas" && (
            <>
              {todo.length > 0 && <div className={styles.todo}><Block title="Precisam de você">{mineList(todo, "precisam de você")}</Block></div>}
              {coming.length > 0 && (
                <dl className={styles.sum}>
                  <div><dt>Reservadas</dt><dd>{coming.length}</dd></div>
                  <div><dt>Horas</dt><dd>{sumText(hours)}</dd></div>
                  <div><dt>Vai receber</dt><dd><Counter value={total} /></dd></div>
                </dl>
              )}
              {calendar.marked.length > 0 && <MyCalendar days={calendar} day={calDay} today={data.day} until={until} blocked={settings.bloqueados} canBook={(d) => busy > 0 && days.includes(d)} tile={mineTile}
                onPick={(d) => { setMineDay(d); const [x] = calendar.on(d).missions; if (split && x) { setPicked(x.m.id); setKept(x.m.id); } }} onBook={(d) => { go("abertas"); setDay(d); }} />}
              {others.length > 0 && <Block title={others.length < next.length ? "Próximas, em outros dias" : "Próximas"}>{mineList(others, "próximas")}</Block>}
              {lost.length > 0 && <Block title="Lugares que você perdeu"><p className={styles.why}>Faltou confirmar a presença no prazo. {lost.some((m) => lostTerm(m, "PAUSE_UNCONFIRMED") > 0) ? "Suas reservas ficam suspensas por um tempo, mas não conta" : "Não conta"} como falta.</p><ul className={styles.tiles}>{lost.map((m) => tile(m, { note: m.people.length < m.seats ? "Ainda há lugar" : "Lotada" }))}</ul></Block>}
              {!busy && (
                <div className={styles.first}>
                  <Blank title={worker.done ? "Seu próximo lugar está livre." : "Sua primeira missão começa aqui."} text="Quando você reservar, ela aparece aqui com horário, endereço e código."><Button onClick={() => go("abertas")}>Ver missões abertas</Button></Blank>
                  {!worker.done && <FirstSteps />}
                </div>
              )}
              {busy < FEW && hints.length > 0 && <Block title={nearest}><ul className={`${styles.tiles} ${styles.hints}`}>{hints.map(openTile)}</ul></Block>}
              {checking.length > 0 && <Block title="Em análise">{mineList(checking, "em análise")}</Block>}
              {unsure.length > 0 && <Block title="Esperando a loja">{mineList(unsure, "esperando a loja")}</Block>}
              {ended.length > 0 && <Block title="Encerradas">{mineList(ended, "encerradas")}</Block>}
              {history.length > 0 && <Block title="Já pagas">
                <Paged items={history} size={DONE} label="Páginas das já pagas" className={styles.paid}>{(part) => <Rows>{part.map((h, i) => <Row key={i} title={role(h.role).name} text={`${h.place}. ${dayName(h.date).replace(/ (?=de )|(?<= de) /g, "\u00a0")}`}>{brl(h.pay)}</Row>)}</Rows>}</Paged>
              </Block>}
            </>
          )}

          {tab === "salvas" && (
            <>
              {!saved.length && !hints.length && <Blank title="Nada salvo ainda." text="Toque na fita de uma missão para guardar aqui e decidir depois."><Button onClick={() => go("abertas")}>Ver missões abertas</Button></Blank>}
              {!saved.length && hints.length > 0 && (
                <div className={styles.none}>
                  <BrandMark state="empty" />
                  <p><strong>Nada salvo ainda.</strong>Toque na fita de uma missão para guardar aqui e decidir depois.</p>
                </div>
              )}
              {!saved.length && list.length > 0 && <h2 className={styles.near}>{nearest}</h2>}
              <Paged items={list} size={PAGE} more>{(part, page) => <ul ref={tiles} key={page} className={`${styles.tiles} ${saved.length ? "" : styles.hints}`}>{part.map(openTile)}</ul>}</Paged>
            </>
          )}
        </div>
      </div>

      {shown && (
        <aside ref={side} className={styles.side} aria-label={`Detalhes, ${role(shown.role).name}`}>
          <h2 key={shown.role}>{role(shown.role).name}</h2>
          <MissionHero mission={shown} />
          <MissionDetail key={`${shown.id}-${round}`} {...detail(shown)} onDone={() => setRound((n) => n + 1)} onPick={(m) => { setPicked(m.id); setKept(m.id); }} />
        </aside>
      )}

      {sheet === "missao" && chosen && !split && <WorkerMission {...detail(chosen)} onClose={close} />}
      {sheet === "missao" && picked && !chosen && <MissionGone onClose={() => { setPicked(null); setKept(null); close(); }} />}
      {sheet === "filtros" && <Filters placed={placed} settings={settings} onClose={close} count={(f) => search(open.filter((m) => matches(m, { ...settings, ...f }, trainings))).length} />}
      {sheet?.train && <WorkerTraining roleId={sheet.train} onClose={() => { setRound((n) => n + 1); setSheet(split ? null : "missao"); }} />}
    </div>
  );
}
