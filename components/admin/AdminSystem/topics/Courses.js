"use client";
/** Cursos: as regras das turmas e o que a pessoa lê em cada curso do aplicativo. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Amount, Card, SaveBar, Setting } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { COURSE_LIMITS, courseStays, itemProblem, newId } from "@/lib/admin/content";
import { textProblem } from "@/lib/admin/textCheck";
import { OpenRows } from "./ItemsSheet";
import Lines from "./Lines";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const NEW = "+", say = (c, roles) => { const r = roles.find((x) => x.id === c.id); return [`${c.minutes} min`, `${c.points.length} ${c.points.length === 1 ? "cuidado" : "cuidados"}`, r ? (r.training ? "a função exige" : "a loja pode pedir") : "para qualquer função"].join(", "); };
function CourseSheet({ course, list, roles, rules, onChange, onRemove, onAdd, onClose }) {
  const [fresh, setFresh] = useState({ id: "", name: "", minutes: 3, points: [""] }), c = course ?? fresh, put = (p) => (course ? onChange({ ...c, ...p }) : setFresh({ ...c, ...p }));
  const bad = itemProblem(c.name, list.filter((x) => x.id !== c.id).map((x) => x.name), { ...rules, max: COURSE_LIMITS.name }), ok = !bad && c.points.every((p) => !textProblem(p, { ...rules, max: COURSE_LIMITS.point })), waits = roles.filter((r) => r.training && !list.some((x) => x.id === r.id));
  return (
    <Sheet title={course ? `Curso: ${c.name || "sem nome"}` : "Curso novo"} onClose={onClose}>{(close) => (
      <>
        {!course && waits.length > 0 && <div><p className={styles.say}>Estas funções pedem curso e ainda não têm um:</p>{waits.map((r) => <button key={r.id} type="button" className={styles.link} aria-pressed={c.id === r.id} onClick={() => put({ id: r.id, name: r.name })}><Icon name={c.id === r.id ? "check" : "plus"} size={18} />{r.name}</button>)}</div>}
        <TextField label="Nome do curso" value={c.name} maxLength={COURSE_LIMITS.name} state={c.name && bad ? "error" : "idle"} error={bad} hint="As pessoas e as empresas veem." onChange={(e) => put({ name: e.target.value })} />
        <Setting name="Tempo de leitura" text="A pessoa vê antes de começar."><Amount label="Tempo de leitura" value={c.minutes} unit={c.minutes === 1 ? "minuto" : "minutos"} min={1} max={COURSE_LIMITS.minutes} onChange={(minutes) => put({ minutes })} /></Setting>
        <div><h3 className={kit.name}>O que a pessoa lê</h3><p className={styles.say}>Ela marca cada cuidado depois de ler. Um por linha, curto e direto.</p>
          <Lines one="Cuidado" items={c.points} rules={{ ...rules, max: COURSE_LIMITS.point }} most={COURSE_LIMITS.points} add="Pôr mais um cuidado" onChange={(points) => put({ points })} /></div>
        {course && (courseStays(c.id, roles) ? <p className={styles.say}>Este curso não sai da lista, porque uma missão pode pedir. Dá para mudar tudo nele.</p> : <button type="button" className={styles.link} onClick={() => { close(); onRemove(c.id); }}><Icon name="close" size={18} />Tirar este curso</button>)}
        <Button full disabled={!course && !ok} className={!course && !ok ? kit.stop : ""} onClick={() => { if (!course) onAdd({ ...c, id: c.id || newId([...list, ...roles], c.name), name: c.name.trim() }); close(); }}>{course ? "Pronto" : "Criar curso"}</Button>
      </>
    )}</Sheet>
  );
}
export default function Courses() {
  const rules = useRuleDraft("cursos"), draft = useContentDraft("cursos"), [open, setOpen] = useState(null), list = draft.value("cursos"), saved = draft.saved("cursos"), roles = rules.saved.ROLES, set = (next) => draft.set("cursos", next), course = list.find((c) => c.id === open);
  const edited = (c) => JSON.stringify(c) !== JSON.stringify(saved.find((x) => x.id === c.id));
  return (
    <div className={kit.topic}>
      <Card title="Cursos do aplicativo" text="A pessoa lê no celular, em poucos minutos. Toque em um para mudar.">
        <Paged items={list} size={10} label="Páginas de cursos">{(slice) => <OpenRows label="Cursos do aplicativo" rows={slice.map((c) => ({ id: c.id, name: c.name || "Sem nome", text: say(c, roles), edited: edited(c) }))} onOpen={setOpen} />}</Paged>
        {list.length < COURSE_LIMITS.courses && <Button variant="secondary" onClick={() => setOpen(NEW)}><Icon name="plus" />Criar curso</Button>}
      </Card>
      <RuleCards topic="cursos" draft={rules} />
      <SaveBar {...joinDrafts(rules, draft)} />
      {(course || open === NEW) && <CourseSheet course={course} list={list} roles={roles} rules={draft.extra} onChange={(c) => set(list.map((x) => (x.id === c.id ? c : x)))} onRemove={(id) => set(list.filter((x) => x.id !== id))} onAdd={(c) => set([...list, c])} onClose={() => setOpen(null)} />}
    </div>
  );
}
