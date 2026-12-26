"use client";
/**
 * Tudo sobre uma missão da empresa: código, equipe e o que falta conferir.
 * Vive em folha (celular) ou em painel (computador). A ação que a loja mais
 * precisa fazer fica presa no pé.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { SupportSheet } from "@/components/app/Settings/Sheets";
import EntryCode from "@/components/company/EntryCode/EntryCode";
import PersonSheet from "@/components/company/PersonSheet/PersonSheet";
import Paged from "@/components/molecules/Paged/Paged";
import Stepper from "@/components/molecules/Stepper/Stepper";
import look from "@/components/worker/MissionDetail/MissionDetail.module.css";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { canPublish } from "@/lib/blocked";
import useFeeName from "@/hooks/useFeeName";
import { awaiting, can, openSeats, plural, priced, reported, walletOf } from "@/lib/company";
import { dayName, dayShort, hourText, hoursUntil, isOver, monthKey, monthName, fullTime, pay, role, ruleOf, time } from "@/lib/missions";
import { opensOn } from "@/lib/booking";
import { feeOf } from "@/lib/fee";
import { brl } from "@/lib/themes";
import { cancelMission, confirmHours, editDetails } from "@/services/missions";
import { goes } from "./Panels";
import Person, { rank } from "./Person";
import useTask from "./useTask";
import { closed, codeWorks, costNow, ended, first, needsOf, perksOf, postedAt } from "./state";
import styles from "./CompanyTeam.module.css";

const [PAGE, MAX_TEXT] = [8, 600]; // o recado publicado já leva como chegar e quem procurar
/** Fora do componente: assim só roda ao abrir, e não a cada volta do relógio. */
const toView = (el) => el?.scrollIntoView({ block: "nearest" });
const TICK = 20000; // o relógio muda o que a loja pode fazer: liberar entrada, informar saída

/** Valor do alto da missão: antes, o custo com todos os lugares; depois, o que foi trabalhado. */
export const costOf = (m) => ({
  total: costNow(m),
  text: m.canceled ? "Cancelada, sem custo" : isOver(m) ? "pelo que foi trabalhado" : `com ${m.seats === 1 ? "o lugar ocupado" : `os ${m.seats} lugares ocupados`}`,
});

/** Lugares e recado. Dia e horário não mudam: já foram combinados com quem reservou. */
function Edit({ m, onDone }) {
  const [wanted, setSeats] = useState(m.seats);
  const [notes, setNotes] = useState(m.notes || "");
  const task = useTask();
  const data = useDemo();
  const least = Math.max(1, m.people.length);
  const seats = Math.max(least, wanted); // alguém pode reservar enquanto a loja edita
  // Paga antes: lugar a mais sai do saldo agora.
  const short = m.prepaid && Math.round((seats - m.seats) * priced(m, pay(m)) * 100) > Math.round(walletOf(data, m.unitId ?? m.unit) * 100);
  const send = async (e) => {
    e.preventDefault();
    if (!short && await task.go("salvar", "Missão atualizada.", "editDetails", editDetails, m.id, { seats, notes: notes.trim() })) onDone();
  };
  return (
    <form className={styles.edit} onSubmit={send}>
      <Stepper label="Pessoas" value={seats} text={String(seats)} min={least} max={Math.max(ruleOf(m, "SEATS_MAX"), m.seats)} onChange={setSeats} less="Uma pessoa a menos" more="Uma pessoa a mais" />
      <p className={styles.soft}>{m.people.length > 0 && seats === least ? `${plural(m.people.length, "pessoa já reservou", "pessoas já reservaram")}. ` : ""}Custo com todos os lugares{m.taxa ? ", com a taxa" : ""}: {brl(priced(m, pay(m)) * seats)}.</p>
      {short && <p role="alert" className={styles.error}>O saldo desta unidade não cobre mais lugares.</p>}
      <label className={styles.field}><strong>Recado</strong><textarea rows={4} maxLength={MAX_TEXT} value={notes} placeholder="Ex.: abastecer o corredor de bebidas." onChange={(e) => setNotes(e.target.value)} /></label>
      <p className={styles.soft}>O dia, o horário, os requisitos e os benefícios não mudam: já foram combinados. Para mudar, cancele esta missão e publique outra.</p>
      {task.trouble}
      <Button full type="submit" status={task.on("salvar")}>Salvar</Button>
      <Button full variant="quiet" onClick={onDone}>Voltar sem salvar</Button>
    </form>
  );
}

/** A equipe inteira em um toque. Sem internet, cada pessoa entra na fila. */
const confirmTeam = Object.assign((id, people) => people.forEach((p) => confirmHours(id, p)), { queued: true });

/** O que já aconteceu e o que falta até a cobrança. */
function steps(m) {
  const came = m.people.filter((p) => ["presente", "finalizada", "analise"].includes(p.status));
  const absent = m.people.filter((p) => p.status === "falta").length;
  const refused = m.people.filter((p) => p.status === "barrada" && p.denied?.stage === "certa").length; // resolvida, sem custo
  const checked = came.length > 0 && came.every((p) => p.hoursOk) && came.length + absent + refused === m.people.length;
  const bill = monthName(monthKey(m.date)).split(" ")[0].toLowerCase();
  return [
    [m.people.length >= m.seats, `${m.people.length} de ${plural(m.seats, "lugar ocupado", "lugares ocupados")}`],
    [came.length > 0, came.length ? `${plural(came.length, "pessoa trabalhou", "pessoas trabalharam")}${absent ? `, ${plural(absent, "falta", "faltas")}` : ""}` : `Entrada com o código, às ${hourText(m.start)}`],
    [checked, checked ? "Horas confirmadas" : "A loja confirma as horas"],
    m.prepaid ? [checked, checked ? "Pago com o saldo da unidade" : "O que não for trabalhado volta para o saldo"]
      : [false, checked ? `Na fatura de ${bill}` : `O valor entra na fatura de ${bill}`],
  ];
}

/** O que a pessoa viu antes de reservar e quem publicou. */
function About({ m }) {
  const posted = postedAt(m);
  const rows = [
    ["Adicional", m.bonus > 0 && `${m.bonus}% sobre a hora, já somado`],
    ["Requisitos", needsOf(m).join(". ") || "Nenhum"],
    ["Benefícios", perksOf(m).join(", ")],
    ["Publicada", [m.by && `por ${m.by}`, posted].filter(Boolean).join(". ")],
  ].filter(([, text]) => text);
  return (
    <section>
      <h3 className={styles.title}>Sobre a missão</h3>
      <dl className={styles.sobre}>{rows.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
    </section>
  );
}

const NEAR = 3;
/** others e onPick, quando existem, mostram as próximas missões da mesma unidade. */
export default function TeamDetail({ mission: m, others = [], onPick }) {
  const feeName = useFeeName();
  const [settings] = useSettings();
  const [mode, setMode] = useState(""); // editar | cancelar | problema
  const [profile, setProfile] = useState(null);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), TICK); return () => clearInterval(t); }, []);
  const may = (what) => can(settings, what);
  const waiting = may("horas") && !m.canceled ? awaiting(m) : [];
  const told = reported(m).length;
  const free = openSeats(m);
  const near = others.filter((x) => x.id !== m.id && x.unitId === m.unitId && !ended(x)).slice(0, NEAR);
  const ahead = !m.canceled && hoursUntil(m) > 0;
  const change = ahead && may("missoes");
  const address = m.address || settings.unidades.find((u) => u.id === m.unitId)?.endereco;
  const back = () => setMode("");
  const inside = m.people.some((p) => p.in != null); // o check-in abre antes do início
  const cancel = useTask();
  const team = useTask();
  const all = () => team.go("todas", `Horas confirmadas. ${goes(m)}`, "confirmHours", confirmTeam, m.id, waiting.map((p) => p.id));
  const [order] = useState(() => new Map([...m.people].sort((a, b) => rank(m, a) - rank(m, b)).map((p, i) => [p.id, i]))); // fixa, para ninguém pular de lugar depois de um toque
  const people = [...m.people].sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));

  const facts = (
    <ul className={styles.facts}>
      <li><Icon name="clock" /><span>{dayName(m.date)}, {fullTime(m)}</span></li>
      <li><Icon name="pin" /><span>{m.unit}{address && address !== m.unit && <small>{address}</small>}</span></li>
      <li><Icon name="wallet" /><span>{brl(pay(m))} por pessoa<small>{brl(m.rate)} por hora{m.taxa ? `, mais ${brl(feeOf(pay(m), m.taxa))} de ${feeName[0].toLowerCase()}${feeName.slice(1)}` : ""}</small></span></li>
    </ul>
  );
  if (mode === "editar" && change) return <div className={styles.root}>{facts}<Edit m={m} onDone={back} /></div>;

  return (
    <div className={styles.root}>
      {facts}
      {may("horas") && codeWorks(m) && <EntryCode mission={m} />}
      {!may("horas") && !m.canceled && <p className={styles.remind}>Você acompanha a equipe e os valores. Quem confirma horas é o gerente ou o responsável.</p>}
      <section>
        <h3 className={styles.title}>Equipe, {m.people.length} de {m.seats}</h3>
        <Paged items={people} size={PAGE} label="Páginas da equipe">{(part, page) => (
          <ul key={page} className={styles.team}>
            {part.map((p, i) => <Person key={p.id} m={m} p={p} i={i} settings={settings} onProfile={setProfile} />)}
            {free > 0 && <li className={styles.free}><div className={styles.seat}><BrandMark state="empty" /><span><strong>{plural(free, "lugar aberto", "lugares abertos")}</strong>{closed(m) ? `A missão abre para as pessoas ${dayName(opensOn(m)).toLowerCase()}.` : "Quem reservar aparece aqui."}</span></div></li>}
            {!m.people.length && !free && <li><p className={styles.nobody}>{m.canceled ? "Ninguém tinha reservado." : "Ninguém reservou esta missão."}</p></li>}
          </ul>
        )}</Paged>
      </section>
      {m.notes && <div className={styles.about}><h3>Recado para a equipe</h3><p>{m.notes}</p></div>}
      <About m={m} />
      <div className={styles.links}>
        {canPublish(settings) && <Link href={`/empresa/nova?repetir=${m.id}`}><Icon name="turn" />Repetir</Link>}
        {change && <button type="button" onClick={() => setMode("editar")}><Icon name="edit" />Editar</button>}
        <button type="button" onClick={() => setMode("problema")}><Icon name="help" />Problema</button>
        {change && <button type="button" aria-expanded={mode === "cancelar"} onClick={() => setMode(mode === "cancelar" ? "" : "cancelar")}><Icon name="close" />Cancelar</button>}
      </div>
      {change && mode === "cancelar" && (
        <div className={styles.open} ref={toView}>
          {inside ? <p>Já tem gente na loja para esta missão. Agora não dá para cancelar.</p> : <p>Cancelar esta missão? {m.people.length ? `${plural(m.people.length, "pessoa já reservou", "pessoas já reservaram")} e ${m.people.length === 1 ? "vai" : "vão"} ver que foi cancelada.` : "Ela sai da lista de missões."}{m.prepaid ? " O valor volta para o saldo da unidade." : ""} Não dá para desfazer.</p>}
          {cancel.trouble}
          <div className={styles.pair}>
            {!inside && <Button full variant="secondary" status={cancel.on("sim")} onClick={async () => { if (await cancel.go("sim", "Missão cancelada.", "cancelMission", cancelMission, m.id)) back(); }}>Sim, cancelar</Button>}
            <Button full variant="quiet" onClick={back}>{inside ? "Entendi" : "Manter missão"}</Button>
          </div>
        </div>
      )}

      {!m.canceled && m.people.length > 0 && (
        <div className={styles.about}><h3>{m.prepaid ? "Até o fim" : "Até a fatura"}</h3>
          <ol className={`${look.steps} ${styles.steps}`}>{steps(m).map(([ok, text]) => <li key={text} className={ok ? styles.ok : ""}>{text}{ok && <span className="sr-only">, feito</span>}</li>)}</ol>
        </div>
      )}
      {near.length > 0 && (
        <div className={styles.about}><h3>Próximas em {m.unit}</h3>
          <ul className={look.more}>{near.map((x) => <li key={x.id}><button type="button" onClick={() => onPick(x)}><RoleArt role={x.role} /><span><strong>{role(x.role).name}</strong>{dayShort(x.date)}, {time(x)}</span><b>{x.people.length} de {x.seats}</b></button></li>)}</ul>
        </div>
      )}

      {(waiting.length > 0 || m.canceled) && (
        <div className={styles.foot}>
          {team.trouble}
          {waiting.length > 0 && <Button full status={team.on("todas")} onClick={all}>{waiting.length === 1 ? `Confirmar horas de ${first(waiting[0])}` : `Confirmar horas de ${waiting.length} pessoas`}</Button>}
          {waiting.length > 0 && told > 0 && <p className={styles.soft}>Os horários informados precisam ser conferidos um a um.</p>}
          {m.canceled && <p className={styles.remind}>Esta missão foi cancelada.</p>}
        </div>
      )}
      {/* Folha dentro de folha: o Esc fecha só a de cima. */}
      {mode === "problema" && <div className={styles.layer} onCancel={(e) => e.stopPropagation()}><SupportSheet kind="problema" where={`${role(m.role).name}, ${m.unit}. ${dayShort(m.date)}`} onClose={back} /></div>}
      {profile && <PersonSheet id={profile.id} name={profile.name} onClose={() => setProfile(null)} />}
    </div>
  );
}
