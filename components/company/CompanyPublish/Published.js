"use client";
/** Missão no ar: os pontos caem conforme as pessoas aceitam. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Vacancies from "@/components/molecules/Vacancies/Vacancies";
import CompanyTeam from "@/components/company/CompanyTeam/CompanyTeam";
import { LIVE } from "@/lib/api";
import { plural } from "@/lib/company";
import { closed } from "@/components/company/CompanyTeam/state";
import { opensOn } from "@/lib/booking";
import { count, dayName, dayShort, role } from "@/lib/missions";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { simulateArrivals } from "@/services/missions";
import { hoursText } from "./form";
import styles from "./CompanyPublish.module.css";

const SHOWN = 11;
export default function Published({ ids, missions, known, onModel, onAgain }) {
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const title = useRef(null);
  const { run, status, problem } = useAction();
  const keep = async () => { if (await run(onModel)) notify("Modelo salvo."); };
  const list = missions.filter((m) => ids.includes(m.id));
  const first = list[0];
  useEffect(() => { title.current?.focus({ preventScroll: true }); return simulateArrivals(ids[0]); }, [ids]);
  if (!first) return null;
  const taken = first.people.length;
  const mission = open && list.find((m) => m.id === open);
  return (
    <div className={styles.done}>
      <section className={styles.stage}>
        <h1 ref={title} tabIndex={-1}>{ids.length > 1 ? `${count(ids.length)} no ar.` : "Missão no ar."}</h1>
        <p>{role(first.role).name}, {first.unit}. {dayShort(first.date)}, {hoursText(first)}.{first.by && ` Publicada por ${first.by}.`}</p>
        <Vacancies total={first.seats} filled={taken} />
        <p aria-live="polite" className={styles.taken}>{taken ? `${taken} de ${first.seats} ${first.seats === 1 ? "lugar ocupado" : "lugares ocupados"}` : closed(first) ? `Abre para as pessoas ${dayName(opensOn(first)).toLowerCase()}.` : "Quem está perto já pode reservar."}</p>
        <div className={styles.acts}>
          <Button as={Link} href="/empresa/missoes">Ver missões</Button>
          <button type="button" onClick={onAgain}>Publicar outra</button>
          <button type="button" disabled={known} aria-disabled={status !== "idle"} onClick={keep}>{known ? "Modelo salvo" : "Salvar como modelo"}</button>
        </div>
      </section>
      <Problem problem={problem} onRetry={keep} />
      <ul className={styles.sent}>
        {(all || list.length <= SHOWN + 1 ? list : list.slice(0, SHOWN)).map((m) => <li key={m.id}><button type="button" onClick={() => setOpen(m.id)}><span><strong>{dayShort(m.date)}</strong>{hoursText(m)}. {plural(m.people.length, "pessoa", "pessoas")} de {m.seats}</span><Icon name="next" /></button></li>)}
        {!all && list.length > SHOWN + 1 && <li><button type="button" onClick={() => setAll(true)}><span><strong>Ver todas</strong>Mais {list.length - SHOWN} dias</span><Icon name="down" /></button></li>}
      </ul>
      {!LIVE && !closed(first) && <p className={styles.soft}>Demonstração: pessoas de exemplo ocupam os lugares da primeira missão. O tempo real depende de quem está disponível.</p>}
      {mission && <CompanyTeam key={mission.id} mission={mission} onClose={() => setOpen(null)} />}
    </div>
  );
}
