"use client";
/** Cursos: o que cada função pede, quantas vagas ela tem agora e o que falta para reservar. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { TRAININGS, isRole } from "@/components/worker/WorkerTraining/WorkerTraining";
import { ROLES, count } from "@/lib/missions";
import { sealName } from "@/lib/rules";
import { available, missingSeal, needsTraining } from "@/lib/worker";
import { freeRoles } from "./sealData";
import styles from "./Courses.module.css";

/** Situação de uma função para esta pessoa: falta o curso, falta a conquista ou está liberada. */
function stateOf(r, data) {
  if (needsTraining({ role: r.id }, data.worker.trainings)) return { id: "curso", text: "Pede um curso curto" };
  const seal = missingSeal({ role: r.id }, data);
  return seal ? { id: "especial", text: `Pede a conquista ${sealName(seal)}` } : { id: "livre", text: "Liberada" };
}

export default function Courses({ data, onSheet }) {
  const { trainings } = data.worker;
  const [all, setAll] = useState(false); // no celular, a lista começa curta
  const open = available(data.missions);
  const extra = TRAININGS.filter((t) => !isRole(t.id));
  const free = freeRoles(data).length;
  const go = (course) => onSheet({ id: "curso", course });
  const asks = (id) => open.filter((m) => m.needs?.trainings?.includes(id)).length;
  const wants = (id) => { const n = asks(id); return n ? ` ${count(n, "vaga pede", "vagas pedem")} este curso.` : ""; };
  return (
    <div className={styles.screen}>
      <section className={styles.hero}>
        <div><h2>{free} de {ROLES.length} funções liberadas</h2><p>{free === ROLES.length ? "Você pode reservar vagas de qualquer função." : "Faça um curso ou ganhe uma conquista para abrir as que faltam."}</p></div>
        <span className={styles.marks} aria-hidden="true">{ROLES.map((r, i) => <BrandMark key={`${r.id}${i < free}`} state={i < free ? "join" : "empty"} />)}</span>
      </section>
      <h2 className={styles.title}>Funções</h2>
      <ul id="funcoes" className={`${styles.roles} ${all ? "" : styles.few}`}>
        {ROLES.map((r) => {
          const state = stateOf(r, data);
          const n = open.filter((m) => m.role === r.id).length;
          const done = trainings.includes(r.id);
          return (
            <li key={r.id} className={state.id === "livre" ? "" : styles.locked}>
              <span className={styles.art}><RoleArt role={r.id} /></span>
              <div><h3>{r.name}</h3><p>{state.text}. {n ? count(n, "vaga aberta", "vagas abertas") : "Sem vagas agora"}.{!done && wants(r.id)}</p></div>
              <div className={styles.act}>
                {state.id === "curso" ? <button type="button" className={styles.start} aria-label={`Fazer curso, ${r.name}`} onClick={() => go(r.id)}>Fazer curso</button> : <>
                  {state.id === "especial" && <button type="button" aria-label={`O que falta para ${r.name}`} onClick={() => onSheet({ id: "especiais" })}>O que falta</button>}
                  {state.id === "livre" && n > 0 && <Link href={`/autonomo/missoes?busca=${encodeURIComponent(r.name)}`}>Ver vagas<span className="sr-only">, {r.name}</span></Link>}
                  <button type="button" aria-label={`${done ? "Rever" : "Fazer"} curso, ${r.name}`} onClick={() => go(r.id)}>{done ? "Rever curso" : "Fazer curso"}</button>
                </>}
              </div>
            </li>
          );
        })}
      </ul>
      {!all && <button type="button" className={styles.more} aria-controls="funcoes" aria-expanded={all} onClick={() => setAll(true)}>Ver todas as {ROLES.length} funções</button>}
      <p className={styles.note}>Só algumas funções exigem curso. Nas outras ele é opcional, mas uma loja pode pedir na missão.</p>
      <h2 className={styles.title}>Para qualquer função</h2>
      <ul className={styles.extra}>
        {extra.map((t) => {
          const done = trainings.includes(t.id);
          return <li key={t.id}><button type="button" onClick={() => go(t.id)}><BrandMark key={String(done)} state={done ? "join" : "empty"} /><span><strong>{t.name}</strong>{done ? "Concluído" : `${t.minutes} minutos de leitura.${wants(t.id)}`}</span><Icon name="next" size={18} /></button></li>;
        })}
      </ul>
    </div>
  );
}
