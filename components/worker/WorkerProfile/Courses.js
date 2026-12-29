"use client";
/** Cursos: o que cada função pede, quantas missões ela tem agora e o que falta para reservar. */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { isRole, trainingsNow } from "@/components/worker/WorkerTraining/WorkerTraining";
import { lessonCount } from "@/lib/lessons";
import { count } from "@/lib/missions";
import { sealName } from "@/lib/rules";
import { asksFor, inPerson, roleNote } from "@/lib/training";
import { available, missingSeal, needsTraining } from "@/lib/worker";
import { doneInClass } from "@/services/classes";
import { useConfig } from "@/services/config";
import Classes from "./Classes";
import { freeRoles, openRoles } from "./sealData";
import WorkCard from "./WorkCard";
import styles from "./Courses.module.css";

/** Situação de uma função para esta pessoa: falta o curso, falta a conquista ou está liberada. */
function stateOf(r, data) {
  if (needsTraining({ role: r.id }, data.worker.trainings)) { const c = trainingsNow().find((t) => t.id === r.id); return { id: "curso", text: asksFor(c), act: inPerson(c) ? "Ver treinamento" : "Fazer curso" }; }
  const seal = missingSeal({ role: r.id }, data);
  return seal ? { id: "especial", text: `Pede a conquista ${sealName(seal)}` } : { id: "livre", text: "Liberada" };
}

const WAYS = [{ id: "online", name: "Online", part: "cursos" }, { id: "presencial", name: "Presenciais", part: "turmas" }];
export default function Courses({ data, settings, parts, onSheet }) {
  const { carteira } = settings;
  useConfig(); // o curso muda na hora
  const { trainings } = data.worker;
  const ways = WAYS.filter((w) => parts[w.part]);
  const router = useRouter(), picked = useSearchParams().get("tipo") === "presencial" ? "presencial" : "online", setWay = (tipo) => router.replace(`/autonomo/perfil?aba=cursos&tipo=${tipo}`, { scroll: false }); // no endereço: "Ver turmas" chega aqui de qualquer lugar
  const way = ways.some((w) => w.id === picked) ? picked : ways[0]?.id;
  const proven = (id) => !!carteira?.liberadas.includes(id);
  const inClass = (id) => trainings.includes(id) && doneInClass(settings, id);
  const [all, setAll] = useState(false); // no celular, a lista começa curta
  const open = available(data.missions);
  const extra = trainingsNow().filter((t) => !isRole(t.id));
  const free = freeRoles(data).length, roles = openRoles();
  const go = (course) => onSheet({ id: "curso", course });
  const asks = (id) => open.filter((m) => m.needs?.trainings?.includes(id)).length;
  const wants = (id) => { const n = asks(id); return n ? ` ${count(n, "missão pede", "missões pedem")} este curso.` : ""; };
  return (
    <div className={styles.screen}>
      <section className={styles.hero}>
        <div><h2>{free} de {roles.length} funções liberadas</h2><p>{free === roles.length ? "Você pode reservar missões de qualquer função." : parts.cursos ? "Faça um curso ou ganhe uma conquista para abrir as que faltam." : "Ganhe uma conquista para abrir as que faltam."}</p></div>
        <span className={styles.marks} aria-hidden="true">{roles.map((r, i) => <BrandMark key={`${r.id}${i < free}`} state={i < free ? "join" : "empty"} />)}</span>
      </section>
      {(parts.cursos || carteira) && <WorkCard card={carteira} trainings={trainings} onOpen={() => onSheet({ id: "carteira" })} />}
      {ways.length > 1 && <div id="turmas" className={styles.ways}><Segmented label="Tipo de curso" options={ways} value={way} onChange={setWay} /></div>}
      {way === "presencial" && <Classes data={data} settings={settings} />}
      {way === "online" && <>
      <h2 className={styles.title}>Funções</h2>
      <ul id="funcoes" className={`${styles.roles} ${all ? "" : styles.few}`}>
        {roles.map((r) => {
          const state = stateOf(r, data);
          const n = open.filter((m) => m.role === r.id).length;
          const done = trainings.includes(r.id) && !proven(r.id);
          return (
            <li key={r.id} className={state.id === "livre" ? "" : styles.locked}>
              <span className={styles.art}><RoleArt role={r.id} /></span>
              <div><h3>{r.name}</h3><p>{proven(r.id) && state.id === "livre" ? "Liberada pela carteira de trabalho" : inClass(r.id) && state.id === "livre" ? "Curso presencial concluído" : state.text}. {n ? count(n, "missão aberta", "missões abertas") : "Sem missões agora"}.{!trainings.includes(r.id) && wants(r.id)}</p></div>
              <div className={styles.act}>
                {state.id === "curso" ? <button type="button" className={styles.start} aria-label={`${state.act}, ${r.name}`} onClick={() => go(r.id)}>{state.act}</button> : <>
                  {state.id === "especial" && <button type="button" aria-label={`O que falta para ${r.name}`} onClick={() => onSheet({ id: "especiais" })}>O que falta</button>}
                  {state.id === "livre" && n > 0 && <Link href={`/autonomo/missoes?busca=${encodeURIComponent(r.name)}`}>Ver missões<span className="sr-only">, {r.name}</span></Link>}
                  <button type="button" aria-label={`${done ? "Rever" : "Fazer"} curso, ${r.name}`} onClick={() => go(r.id)}>{done ? "Rever curso" : "Fazer curso"}</button>
                </>}
              </div>
            </li>
          );
        })}
      </ul>
      {!all && <button type="button" className={styles.more} aria-controls="funcoes" aria-expanded={all} onClick={() => setAll(true)}>Ver todas as {roles.length} funções</button>}
      <p className={styles.note}>{roleNote(roles)}</p>
      <h2 className={styles.title}>Para qualquer função</h2>
      <ul className={styles.extra}>
        {extra.map((t) => {
          const done = trainings.includes(t.id);
          return <li key={t.id}><button type="button" onClick={() => go(t.id)}><BrandMark key={String(done)} state={done ? "join" : "empty"} /><span><strong>{t.name}</strong>{done ? "Concluído" : `${t.minutes} ${t.minutes === 1 ? "minuto" : "minutos"}${t.lessons?.length ? `, ${lessonCount(t.lessons.length)}` : " de leitura"}.${wants(t.id)}`}</span><Icon name="next" size={18} /></button></li>;
        })}
      </ul>
      </>}
    </div>
  );
}
