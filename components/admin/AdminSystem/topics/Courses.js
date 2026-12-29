"use client";
/** Cursos: as aulas de cada curso do aplicativo (leitura, vídeo e PDF), os cuidados, e as regras das turmas. */
import { useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Amount, Card, Choice, Items, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { COURSE_LIMITS, courseStays, itemProblem, newId } from "@/lib/admin/content";
import { LESSON_LIMITS, lessonCount, lessonSay } from "@/lib/lessons";
import { GIVERS, giverOf, takesCard, WAYS, wayOf } from "@/lib/training";
import { textProblem } from "@/lib/admin/textCheck";
import { OpenRows } from "./ItemsSheet";
import LessonForm from "./LessonForm";
import Lines from "./Lines";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const NEW = "+", say = (c, roles) => { const r = roles.find((x) => x.id === c.id); return [`${c.minutes} min`, c.lessons?.length && lessonCount(c.lessons.length), `${c.points.length} ${c.points.length === 1 ? "cuidado" : "cuidados"}`, wayOf(c) !== "app" && (wayOf(c) === "ambos" ? "aplicativo e presencial" : "presencial"), r ? (r.training ? "a função exige" : "a loja pode pedir") : "para qualquer função"].filter(Boolean).join(", "); };
const WAY_SAYS = { app: "Conclui aqui no aplicativo, e a função abre na hora.", presencial: "A função só abre quando a equipe confirma o treinamento presencial.", ambos: "A função abre depois do curso no aplicativo e do treinamento presencial." };
function CourseSheet({ classes, course, list, roles, rules, onChange, onRemove, onAdd, onClose }) {
  const [fresh, setFresh] = useState({ id: "", name: "", minutes: 3, points: [""] }), [lesson, setLesson] = useState(null), c = course ?? fresh, put = (p) => (course ? onChange({ ...c, ...p }) : setFresh({ ...c, ...p }));
  const way = wayOf(c), lessons = c.lessons ?? [], one = lessons.find((l) => l.id === lesson), setLessons = (l) => put({ lessons: l });
  const bad = itemProblem(c.name, list.filter((x) => x.id !== c.id).map((x) => x.name), { ...rules, max: COURSE_LIMITS.name }), ok = !bad && c.points.every((p) => !textProblem(p, { ...rules, max: COURSE_LIMITS.point })) && (way === "presencial" || c.points.length > 0 || lessons.length > 0), waits = roles.filter((r) => r.training && !list.some((x) => x.id === r.id));
  return (
    <Sheet title={lesson ? (one ? "Mudar aula" : "Aula nova") : course ? `Curso: ${c.name || "sem nome"}` : "Curso novo"} onClose={onClose}>{(close) => (lesson ? (
      <LessonForm key={lesson} old={one} id={one ? one.id : newId(lessons, "aula")} rules={rules} onBack={() => setLesson(null)} onRemove={one && (lessons.length > 1 || c.points.length || way === "presencial") ? () => { setLessons(lessons.filter((l) => l.id !== one.id)); setLesson(null); } : null}
        onSave={(l) => { setLessons(one ? lessons.map((x) => (x.id === l.id ? l : x)) : [...lessons, l]); setLesson(null); }} />
    ) : (
      <>
        {!course && waits.length > 0 && <div><p className={styles.say}>Estas funções pedem curso e ainda não têm um:</p>{waits.map((r) => <button key={r.id} type="button" className={styles.link} aria-pressed={c.id === r.id} onClick={() => put({ id: r.id, name: r.name })}><Icon name={c.id === r.id ? "check" : "plus"} size={18} />{r.name}</button>)}</div>}
        <TextField label="Nome do curso" value={c.name} maxLength={COURSE_LIMITS.name} state={c.name && bad ? "error" : "idle"} error={bad} hint="As pessoas e as empresas veem." onChange={(e) => put({ name: e.target.value })} />
        <Setting name="Quanto tempo leva" text="A pessoa vê antes de começar."><Amount label="Quanto tempo leva" value={c.minutes} unit={c.minutes === 1 ? "minuto" : "minutos"} min={1} max={COURSE_LIMITS.minutes} onChange={(minutes) => put({ minutes })} /></Setting>
        <Setting wide name="Como a pessoa faz" text={WAY_SAYS[way]}><Choice label="Como a pessoa faz" options={WAYS} value={way} onChange={(v) => put({ way: v })} /></Setting>
        {way !== "app" && (classes ? <p className={styles.say}>Marque as turmas em <Link href="/admin/cursos">Cursos presenciais</Link>. Se o treinamento foi dado por fora, confirme na ficha da pessoa.</p> : <p className={styles.say}>As turmas estão desligadas. Ligue antes, em Partes ligadas e desligadas, para poder salvar.</p>)}
        <Setting wide name="Quem dá o treinamento" text="A pessoa vê no curso."><Choice label="Quem dá o treinamento" options={GIVERS} value={giverOf(c)} onChange={(by) => put({ by })} /></Setting>
        {roles.some((r) => r.id === c.id) && <Setting name="Aceitar carteira de trabalho" text={takesCard(c) ? "Quem comprova que já trabalhou na função não precisa do curso." : "Mesmo com experiência, a pessoa precisa do curso."}><Toggle label="Aceitar carteira de trabalho" value={takesCard(c)} onChange={(card) => put({ card })} /></Setting>}
        <div><h3 className={kit.name}>Aulas</h3><p className={styles.say}>{way === "presencial" && !lessons.length ? "Se quiser, ponha material para a pessoa ver antes da turma." : lessons.length ? "A pessoa faz nesta ordem. Toque em uma para mudar." : "Ponha textos, vídeos e PDFs. A pessoa vai concluindo um de cada vez."}</p>
          {lessons.length > 0 && <div className={styles.after}><Items label="Aulas" items={lessons.map((l) => ({ id: l.id, name: l.title, text: lessonSay(l) }))} onOpen={setLesson} onChange={(l) => setLessons(l.map((x) => lessons.find((y) => y.id === x.id)))} onRemove={(id) => setLessons(lessons.filter((l) => l.id !== id))} /></div>}
          {lessons.length < LESSON_LIMITS.lessons && <div className={styles.after}><Button variant="secondary" onClick={() => setLesson(NEW)}><Icon name="plus" />Pôr aula</Button></div>}</div>
        <div><h3 className={kit.name}>Cuidados</h3><p className={styles.say}>{lessons.length ? "Aparecem no final, depois das aulas. " : ""}A pessoa marca cada um depois de ler. Um por linha, curto e direto.</p>
          <Lines one="Cuidado" items={c.points} rules={{ ...rules, max: COURSE_LIMITS.point }} most={COURSE_LIMITS.points} least={lessons.length || way === "presencial" ? 0 : 1} add="Pôr mais um cuidado" onChange={(points) => put({ points })} /></div>
        {course && (courseStays(c.id, roles) ? <p className={styles.say}>Este curso não sai da lista, porque uma missão pode pedir. Dá para mudar tudo nele.</p> : <button type="button" className={styles.link} onClick={() => { close(); onRemove(c.id); }}><Icon name="close" size={18} />Tirar este curso</button>)}
        <Button full disabled={!course && !ok} className={!course && !ok ? kit.stop : ""} onClick={() => { if (!course) onAdd({ ...c, id: c.id || newId([...list, ...roles], c.name), name: c.name.trim() }); close(); }}>{course ? "Pronto" : "Criar curso"}</Button>
      </>
    ))}</Sheet>
  );
}
export default function Courses() {
  const rules = useRuleDraft("cursos"), draft = useContentDraft("cursos"), [open, setOpen] = useState(null), list = draft.value("cursos"), saved = draft.saved("cursos"), roles = rules.saved.ROLES, set = (next) => draft.set("cursos", next), course = list.find((c) => c.id === open);
  const edited = (c) => JSON.stringify(c) !== JSON.stringify(saved.find((x) => x.id === c.id));
  return (
    <div className={kit.topic}>
      <Card title="Cursos do aplicativo" text="Leitura, vídeo e PDF. Toque em um curso para pôr aulas ou mudar.">
        <Paged items={list} size={10} label="Páginas de cursos">{(slice) => <OpenRows label="Cursos do aplicativo" rows={slice.map((c) => ({ id: c.id, name: c.name || "Sem nome", text: say(c, roles), edited: edited(c) }))} onOpen={setOpen} />}</Paged>
        {list.length < COURSE_LIMITS.courses && <Button variant="secondary" onClick={() => setOpen(NEW)}><Icon name="plus" />Criar curso</Button>}
      </Card>
      <RuleCards topic="cursos" draft={rules} />
      <SaveBar {...joinDrafts(rules, draft)} />
      {(course || open === NEW) && <CourseSheet classes={rules.saved.CLASSES !== false} course={course} list={list} roles={roles} rules={draft.extra} onChange={(c) => set(list.map((x) => (x.id === c.id ? c : x)))} onRemove={(id) => set(list.filter((x) => x.id !== id))} onAdd={(c) => set([...list, c])} onClose={() => setOpen(null)} />}
    </div>
  );
}
