"use client";
/** O que a loja oferece (benefícios e adicional) e quem pode reservar (nota, cursos e conquista). */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import Search, { has } from "@/components/molecules/Search/Search";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { TRAININGS, isRole } from "@/components/worker/WorkerTraining/WorkerTraining";
import { plural } from "@/lib/company";
import { suggestBonus } from "@/lib/holidays";
import { role } from "@/lib/missions";
import { BONUS, MIN_RATING, PERKS, ROW_MAX, ROW_REST, ROW_SCOPE, SEALS } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { rateWith } from "@/services/missions";
import { ratingText } from "./form";
import styles from "./CompanyPublish.module.css";

const percent = (n) => (n ? `+${n}%` : "Sem");

/** Várias escolhas; nenhuma marcada quer dizer nenhuma. */
const Picks = ({ label, options, value, onChange, children }) => (
  <div className={styles.picks} role="group" aria-label={label}>
    {options.map(([id, name]) => { const on = value.includes(id); return <button key={id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== id) : [...value, id])}>{name}</button>; })}
    {children}
  </div>
);

/** Todos os cursos, com busca. Dá para marcar mais de um. */
function CourseSheet({ courses, value, onChange, onClose }) {
  const [query, setQuery] = useState("");
  const found = courses.filter((t) => has(t.name, query));
  return (
    <Sheet title="Cursos" onClose={onClose}>
      {(close) => (
        <>
          <div className={styles.find}><Search label="Buscar curso" value={query} onChange={setQuery} /></div>
          <div className={styles.courses}>
            {found.map((t) => <Checkbox key={t.id} checked={value.includes(t.id)} onChange={(on) => onChange(on ? [...value, t.id] : value.filter((x) => x !== t.id))}>{t.name}</Checkbox>)}
            {!found.length && <p className={styles.soft}>Nenhum curso com “{query.trim()}”.</p>}
          </div>
          <Button full onClick={close}>{value.length ? `Pedir ${plural(value.length, "curso", "cursos")}` : "Não pedir curso"}</Button>
        </>
      )}
    </Sheet>
  );
}

export function Offer({ form, set }) {
  const { roleId, days, start, hours, perks, bonus } = form;
  const tip = suggestBonus(days, start, hours);
  return (
    <>
      <div className={styles.field}><h3>Benefícios</h3><Picks label="Benefícios" options={PERKS} value={perks} onChange={(v) => set({ perks: v })} /></div>
      <div className={styles.field}>
        <h3>Adicional por hora</h3>
        <Segmented label="Adicional por hora" options={BONUS.map((id) => ({ id, name: percent(id) }))} value={bonus} onChange={(v) => set({ bonus: v })} />
        {roleId && bonus > 0 && <p className={styles.soft}>{brl(rateWith(roleId, bonus))} por hora, em vez de {brl(role(roleId).rate)}.{days.length > 1 && " Vale para todos os dias escolhidos."}</p>}
        {tip && bonus < tip.value && (
          <div className={styles.hint}>
            <p><strong>{tip.reasons.slice(0, 3).join(". ")}.</strong> Um adicional pode ajudar a completar a equipe. A sugestão é um exemplo, e quem decide é a empresa.{tip.some && " Para pagar mais só nesses dias, publique-os separados."}</p>
            <button type="button" onClick={() => set({ bonus: tip.value })}>Usar {percent(tip.value)}</button>
          </div>
        )}
      </div>
    </>
  );
}

/** fits: quantas das pessoas conhecidas podem reservar. */
export function Needs({ form, set, known, fits, seats, any }) {
  const { roleId, rating, trainings, seal } = form;
  const r = role(roleId);
  const courses = TRAININGS.filter((t) => !(r?.training && t.id === roleId));
  const [all, setAll] = useState(false);
  // Na tela: o curso desta função, os que valem para todas e os já escolhidos. O resto fica na lista.
  const main = courses.filter((t) => t.id === roleId || !isRole(t.id) || trainings.includes(t.id));
  const wanted = trainings.filter((id) => courses.some((t) => t.id === id));
  const pick = (v) => set({ trainings: v });
  const seals = SEALS.filter((s) => s.id !== r?.seal);
  const chosen = seals.find((s) => s.id === seal);
  return (
    <>
      <div className={styles.field}><h3>Nota mínima</h3><Segmented label="Nota mínima" options={MIN_RATING.map((id) => ({ id, name: ratingText(id) }))} value={rating} onChange={(v) => set({ rating: v })} /></div>
      <div className={styles.field}><h3>Cursos feitos no aplicativo</h3><Picks label="Cursos" options={main.map((t) => [t.id, t.name])} value={wanted} onChange={pick}>
        {courses.length > main.length && <button type="button" onClick={() => setAll(true)}>Ver todos ({courses.length})</button>}
      </Picks></div>
      <div className={styles.field}><h3>Conquista</h3>
        <Segmented label="Conquista" options={[{ id: "", name: "Nenhuma" }, ...seals]} value={chosen ? seal : ""} onChange={(v) => set({ seal: v })} />
        {chosen && <p className={styles.soft}>{chosen.name}: {chosen.text.toLowerCase()}.</p>}
      </div>
      <div className={styles.reach} aria-live="polite">
        {any && roleId && known > 0 && <>
          <p><strong>{fits} de {plural(known, "pessoa", "pessoas")}</strong> que já {known === 1 ? "trabalhou" : "trabalharam"} aqui {fits === 1 ? "pode" : "podem"} reservar.{fits < seats && ` É menos do que ${seats === 1 ? "o lugar" : `os ${seats} lugares`} desta missão.`}</p>
          <span className={styles.crew} style={{ "--a": fits / known }} aria-hidden="true"><i /><b /></span>
        </>}
        <p className={styles.soft}>{!any ? "Sem exigência, a missão abre para mais gente." : "Quanto mais você pede, menos gente pode reservar."}{any && roleId && known > 0 && " A conta usa perfis de exemplo e não inclui quem ainda não veio."}</p>
        {ROW_MAX > 0 && <p className={styles.soft}>Cada pessoa faz no máximo {plural(ROW_MAX, "missão seguida", "missões seguidas")} na mesma {ROW_SCOPE === "empresa" ? "empresa" : "unidade"}. Depois de {plural(ROW_REST, "dia", "dias")} sem missão ali, pode reservar de novo.</p>}
      </div>
      {all && <CourseSheet courses={courses} value={wanted} onChange={pick} onClose={() => setAll(false)} />}
    </>
  );
}
/** A função já exige algo por conta própria. */
export function RoleNote({ roleId }) {
  const r = role(roleId);
  const seal = SEALS.find((s) => s.id === r?.seal);
  if (seal) return <p className={styles.special}><Icon name="shield" size={24} /><span><strong>{r.name} é uma função especial.</strong> Só reserva quem tem a conquista {seal.name}: {seal.text.toLowerCase()}.</span></p>;
  if (r?.training) return <p className={styles.special}><Icon name="check" size={24} /><span><strong>{r.name} pede curso.</strong> Só reserva quem concluiu o treinamento no aplicativo.</span></p>;
  return null;
}
