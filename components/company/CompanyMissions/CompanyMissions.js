"use client";
/**
 * CompanyMissions: acompanhar, conferir e rever as missões da empresa.
 *
 * Computador: lista de um lado; do outro, a missão na altura toda da tela.
 * Celular:    a lista ocupa a tela e a missão abre em folha.
 * A grade e o painel são os mesmos da tela do autônomo.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import FirstSteps from "@/components/app/FirstSteps/FirstSteps";
import Blank from "@/components/app/Blank/Blank";
import Problem from "@/components/app/Problem/Problem";
import { Empty, PageHead } from "@/components/app/Page/Page";
import DayStrip from "@/components/molecules/DayStrip/DayStrip";
import Paged from "@/components/molecules/Paged/Paged";
import { has } from "@/components/molecules/Search/Search";
import Segmented from "@/components/molecules/Segmented/Segmented";
import CompanyTeam from "@/components/company/CompanyTeam/CompanyTeam";
import TeamDetail, { costOf } from "@/components/company/CompanyTeam/TeamDetail";
import { canPublish } from "@/lib/blocked";
import { asks, costNow, covers, ended, endsAt, stateOf, urgent, visible } from "@/components/company/CompanyTeam/state";
import useTask from "@/components/company/CompanyTeam/useTask";
import { MissionHero } from "@/components/worker/MissionDetail/MissionDetail";
import MissionTile from "@/components/worker/MissionTile/MissionTile";
import grid from "@/components/worker/WorkerMissions/WorkerMissions.module.css";
import useDemo from "@/hooks/useDemo";
import useGlide from "@/hooks/useGlide";
import useMedia from "@/hooks/useMedia";
import useSettings from "@/hooks/useSettings";
import { ALL, can, openSeats, plural, prepaid, unitsOf } from "@/lib/company";
import download from "@/lib/download";
import { ROLES, addDays, count, dayShort, monthKey, monthName, role } from "@/lib/missions";
import { explain } from "@/lib/problems";
import { brl } from "@/lib/themes";
import missionSheet from "./sheet";
import styles from "./CompanyMissions.module.css";

const DAYS = 14;
const PAGE = 12; // fecha linhas de 1, 2, 3 ou 4 cartões
const SEATS = 5;
const NOT_FOUND = explain({ code: "nao-existe", status: 404, message: "Não encontramos esta missão. Ela pode ser de uma unidade que você não acompanha." });
const TABS = ["proximas", "conferir", "encerradas"];

function Seats({ m }) {
  const taken = Math.min(m.people.length, m.seats);
  return (
    <span className={styles.seats}>
      <span className={styles.marks} aria-hidden="true">{Array.from({ length: Math.min(SEATS, m.seats) }, (_, i) => <BrandMark key={`${i}-${i < taken}`} state={i < taken ? "join" : "empty"} />)}</span>
      {taken} de {m.seats}<span className="sr-only"> lugares ocupados</span>
    </span>
  );
}

const PATH = [["Publique", "Diga quem você precisa, quando e onde."], ["Acompanhe", "Veja quem reservou e o perfil de cada pessoa."], ["Receba a equipe", "Mostre o QR Code na entrada e na saída."], ["Confirme as horas", "Só entra na cobrança o que foi trabalhado."]];

export default function CompanyMissions() {
  const { missions, day: now } = useDemo();
  const [settings] = useSettings();
  const unidades = unitsOf(settings); // quem cuida de uma unidade só vê a dela
  const publishes = canPublish(settings);
  const split = useMedia("(min-width: 1180px)");
  const params = useSearchParams(); // ?aba=conferir e ?missao=id abrem a tela já no ponto certo
  const [tab, setTab] = useState(TABS.includes(params.get("aba")) ? params.get("aba") : TABS[0]);
  const [query, setQuery] = useState("");
  const [chosenUnit, setUnit] = useState(ALL);
  const [job, setJob] = useState(ALL);
  const [day, setDay] = useState(null);
  const [month, setMonth] = useState(ALL); // só em Encerradas
  const [lack, setLack] = useState(false); // só as que ainda têm lugar
  const [picked, setPicked] = useState(params.get("missao"));
  const [kept, setKept] = useState(params.get("missao")); // a missão aberta não some do painel quando muda de aba
  const [sheet, setSheet] = useState(!!params.get("missao"));
  const [asked, setAsked] = useState(params.get("missao")); // o endereço pode trazer uma missão que esta pessoa não vê
  const sheetFile = useTask();
  const side = useRef(null);
  const tiles = useGlide();

  const unit = unidades.some((u) => u.id === chosenUnit) ? chosenUnit : ALL;
  const every = visible(missions, settings);
  const fits = every.filter((m) => (unit === ALL || m.unitId === unit) && (job === ALL || m.role === job)
    && has(`${role(m.role).name} ${m.unit} ${m.people.map((p) => p.name).join(" ")}`, query));
  const next = fits.filter((m) => !ended(m));
  const past = fits.filter((m) => ended(m) && !asks(m)).reverse();
  const months = [...new Set(every.filter((m) => ended(m) && !asks(m)).map((m) => monthKey(m.date)))].sort().reverse();
  const lists = {
    proximas: next.filter((m) => (!day || covers(m, day)) && (!lack || openSeats(m) > 0)),
    conferir: fits.filter(asks),
    encerradas: past.filter((m) => month === ALL || monthKey(m.date) === month),
  };
  const list = lists[tab];
  const chosen = every.find((m) => m.id === picked);
  const shown = split ? (chosen && (list.includes(chosen) || kept === picked) ? chosen : list[0]) : null;
  useEffect(() => { side.current?.scrollTo({ top: 0 }); }, [shown?.id]);

  const go = (id) => { setTab(id); setPicked(null); setKept(null); };
  // O endereço troca com a tela já aberta (guia, aviso): a aba acompanha.
  const askedTab = params.get("aba"), was = useRef(askedTab);
  useEffect(() => { if (was.current !== askedTab) { was.current = askedTab; go(TABS.includes(askedTab) ? askedTab : TABS[0]); } }, [askedTab]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (m) => { setPicked(m.id); setKept(m.id); setSheet(true); };
  const narrow = (set) => (v) => { set(v); setPicked(null); setKept(null); };
  const filtered = !!query.trim() || unit !== ALL || job !== ALL || (tab === "encerradas" && month !== ALL);
  const clear = () => { setQuery(""); setUnit(ALL); setJob(ALL); setMonth(ALL); setDay(null); setLack(false); setPicked(null); setKept(null); };

  const on = (d) => next.filter((m) => covers(m, d));
  const starts = (d) => next.filter((m) => m.date === d);
  const lacking = (d) => starts(d).reduce((t, m) => t + openSeats(m), 0);
  const full = (d) => starts(d).length > 0 && starts(d).every((m) => m.people.length >= m.seats);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(now, i));
  const cost = list.reduce((t, m) => t + costNow(m), 0);
  const seats = list.reduce((t, m) => t + m.seats, 0);
  const taken = list.reduce((t, m) => t + m.people.length, 0);
  const tag = (n) => (n ? ` (${n})` : "");
  const save = () => sheetFile.go("planilha", "Planilha baixada.", "downloadMissions", () => download("ponto-uniao-missoes.csv", `\ufeff${missionSheet(lists.encerradas)}`, "text/csv;charset=utf-8"));
  const missing = asked && !every.some((m) => m.id === asked);
  const publish = publishes && <Button as={Link} href="/empresa/nova">Publicar missão</Button>;

  if (!every.length && !publishes) return <><PageHead title="Missões" /><Blank title="Nenhuma missão ainda." text={can(settings, "publicar") ? "Quando der para publicar de novo, a equipe e os valores aparecem nesta tela." : "Quando o gerente ou o responsável publicar, você acompanha a equipe e os valores nesta tela."} /></>;
  if (!every.length) return (
    <>
      <PageHead title="Missões" />
      <Blank title="Sua primeira missão começa aqui." text="Escolha a função, o dia e quantas pessoas você precisa. Quem reservar aparece nesta tela, com o QR Code de entrada e as horas para confirmar.">{publish}</Blank>
      <div data-guia="lista" className={styles.first}><FirstSteps title="Como uma missão acontece" steps={PATH} /></div>
    </>
  );

  const nothing = {
    proximas: day ? `Nenhuma missão ${lack ? "com lugar " : ""}em ${dayShort(day).toLowerCase()}.` : lack ? "Todos os lugares estão ocupados." : null,
    conferir: null, encerradas: null,
  }[tab];
  const calm = {
    proximas: ["Nenhuma missão marcada.", publishes ? "Publique a próxima e acompanhe aqui quem reservou." : "As próximas aparecem aqui quando forem publicadas."],
    conferir: ["Tudo conferido.", "Quando uma missão terminar, as horas aparecem aqui para você confirmar."],
    encerradas: ["Nada encerrado ainda.", "Depois de conferida, a missão fica guardada aqui com a equipe e o valor."],
  }[tab];

  return (
    <div className={`${grid.screen} ${shown ? grid.split : ""}`}>
      <div className={grid.list}>
        <PageHead title="Missões">{publishes && <div className={styles.add}><Button as={Link} href="/empresa/nova">Publicar</Button></div>}</PageHead>
        {missing && <div className={styles.fail}><Problem problem={NOT_FOUND} onRefresh={() => setAsked(null)} /></div>}
        <div className={styles.tabs}><Segmented label="Quais missões" value={tab} onChange={go} options={[
          { id: "proximas", name: "Próximas" }, { id: "conferir", name: `Conferir${tag(lists.conferir.length)}` }, { id: "encerradas", name: "Encerradas" }]} /></div>
        <div className={styles.tools}>
          <label className={grid.search}><Icon name="search" /><span className="sr-only">Buscar por função, unidade ou pessoa</span>
            <input type="search" placeholder="Função, unidade ou pessoa" value={query} onChange={(e) => narrow(setQuery)(e.target.value)} /></label>
          {unidades.length > 1 && <Select label="Unidade" value={unit} onChange={narrow(setUnit)} options={[[ALL, "Unidades"], ...unidades.map((u) => [u.id, u.nome])]} />}
          <Select label="Função" value={job} onChange={narrow(setJob)} options={[[ALL, "Funções"], ...ROLES.map((r) => [r.id, r.name])]} />
        </div>

        <div key={tab} data-guia="lista" className={grid.main}>
          {tab === "proximas" && (
            <div className={grid.days}>
              <DayStrip label="Escolha o dia" days={days} selected={day} on={days.filter(full)} dim={(d) => !on(d).length} onPick={(d) => narrow(setDay)(d === day ? null : d)}
                tag={(d) => (!on(d).length ? "Livre" : !starts(d).length ? `Até ${endsAt(on(d)[0])}` : lacking(d) ? plural(lacking(d), "lugar", "lugares") : full(d) ? "Cheio" : "Hoje")}
                hint={(d) => (on(d).length ? `${count(on(d).length)}, ${lacking(d) ? plural(lacking(d), "lugar aberto", "lugares abertos") : "sem lugar aberto"}` : "sem missões")} />
            </div>
          )}
          <div className={styles.bar}>
            <div>
              <h2 aria-live="polite">{list.length ? count(list.length) : "Nenhuma missão"}{tab === "proximas" && day && ` em ${dayShort(day).toLowerCase()}`}</h2>
              {list.length > 0 && <p>{tab === "proximas" ? `${taken.toLocaleString("pt-BR")} de ${seats.toLocaleString("pt-BR")} lugares ocupados. Até ${brl(cost)}.` : tab === "conferir" ? !can(settings, "horas") ? "Quem responde é o gerente ou o responsável." : prepaid(settings) ? "As horas só são pagas depois da sua resposta." : "As horas só entram na fatura depois da sua resposta." : `${brl(cost)} pelo que foi trabalhado.`}</p>}
            </div>
            {(tab === "proximas" ? day || next.length > 0 : tab === "encerradas") && <div className={`${styles.acts} ${tab === "encerradas" ? styles.past : ""}`}>
              {tab === "proximas" && day && <button type="button" className={grid.link} onClick={() => narrow(setDay)(null)}>Todos os dias</button>}
              {tab === "proximas" && next.length > 0 && <button type="button" className={styles.toggle} aria-pressed={lack} onClick={() => narrow(setLack)(!lack)}>Só com lugar</button>}
              {tab === "encerradas" && months.length > 1 && <Select label="Mês" value={month} onChange={narrow(setMonth)} options={[[ALL, "Meses"], ...months.map((k) => [k, monthName(k)])]} />}
              {tab === "encerradas" && list.length > 0 && <button type="button" className={styles.toggle} aria-disabled={sheetFile.on("planilha") !== "idle"} onClick={save}><Icon name="download" />Planilha</button>}
            </div>}
          </div>
          {tab === "encerradas" && <div className={styles.fail}>{sheetFile.trouble}</div>}
          {list.length ? (
            <Paged items={list} size={PAGE} label="Páginas de missões" reset={`${day}${lack}${query}${unit}${job}${month}`} onTurn={([m]) => { if (split) { setPicked(m.id); setKept(m.id); } }}>{(part, page) => (
              <ul ref={tiles} key={page} className={grid.tiles}>
                {part.map((m) => {
                  const state = stateOf(m);
                  const calls = urgent(state);
                  return <li key={m.id} data-id={m.id}><MissionTile mission={m} place={m.unit} value={costNow(m)} active={shown?.id === m.id} status={calls ? state : undefined} note={calls ? undefined : state} onOpen={() => pick(m)}><Seats m={m} /></MissionTile></li>;
                })}
              </ul>
            )}</Paged>
          ) : filtered || nothing ? (
            <Empty action={<button type="button" className={grid.link} onClick={clear}>Limpar filtros</button>}>{filtered ? "Nada encontrado com esses filtros." : nothing}</Empty>
          ) : <Blank title={calm[0]} text={calm[1]}>{tab === "proximas" ? publish : <Button variant="secondary" onClick={() => go("proximas")}>Ver próximas</Button>}</Blank>}
        </div>
      </div>

      {shown && (
        <aside ref={side} className={grid.side} aria-label={`Missão, ${role(shown.role).name}`}>
          <h2 key={shown.role}>{role(shown.role).name}</h2>
          <MissionHero mission={shown} {...costOf(shown)} />
          {/* Tocou em algo no painel: a missão fica aberta mesmo que saia da lista. */}
          <div className={styles.detail} onClickCapture={() => { setPicked(shown.id); setKept(shown.id); }}><TeamDetail key={shown.id} mission={shown} others={every} onPick={(m) => { setPicked(m.id); setKept(m.id); }} /></div>
        </aside>
      )}
      {!split && sheet && chosen && <CompanyTeam key={chosen.id} mission={chosen} onClose={() => setSheet(false)} />}
    </div>
  );
}
