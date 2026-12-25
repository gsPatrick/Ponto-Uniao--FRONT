"use client";
/** Missões abertas de verdade, para uma tela ainda vazia ter um próximo passo. */
import Link from "next/link";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { List, part } from "@/components/worker/WorkerEarnings/parts";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { bySoonest, dayShort, pay, role } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { available, clashOf, matches, qualifies } from "@/lib/worker";
import { fullTime } from "@/components/worker/WorkerMission/say";
import styles from "./Openings.module.css";

export default function Openings({ title = "Missões que pagam mais", max = 3 }) {
  const data = useDemo();
  const { missions, worker } = data;
  const [settings] = useSettings();
  const list = available(missions).filter((m) => matches(m, settings, worker.trainings) && qualifies(m, data) && !clashOf(m, missions)).sort((a, b) => pay(b) - pay(a) || bySoonest(a, b)).slice(0, max);
  if (!list.length || settings.conta === "desativada") return null;
  return (
    <div className={styles.root}>
      <div className={styles.head}><h2>{title}</h2><Link href="/autonomo/missoes">Ver todas</Link></div>
      <List>
        {list.map((m) => (
          <li key={m.id}><Link href={`/autonomo/missoes?missao=${m.id}`}>
            <span className={part.art}><RoleArt role={m.role} /></span>
            <span className={part.name}><strong>{role(m.role).name}</strong><span>{m.place}. {dayShort(m.date)}, {fullTime(m)}</span></span>
            <b>{brl(pay(m))}</b>
          </Link></li>
        ))}
      </List>
    </div>
  );
}
