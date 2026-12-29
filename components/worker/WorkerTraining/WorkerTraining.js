"use client";
/** Curso curto. O da função que pede treinamento libera as missões dela; os outros valem quando a loja pede. */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Lesson, LessonList } from "@/components/worker/Lessons/Lessons";
import { LIVE } from "@/lib/api";
import { ROLES, role } from "@/lib/missions";
import { notify } from "@/lib/notify";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { configNow, useConfig } from "@/services/config";
import { finishTraining } from "@/services/missions";
import { APP_PART, GIVERS, giverOf, inPerson, nameOf, wayOf } from "@/lib/training";
import { finishLesson, openCourse } from "@/services/lessons";
import { courseDone } from "@/services/profile";
import styles from "./WorkerTraining.module.css";

/** Os cursos de agora: a equipe troca em Sistema. */
export const trainingsNow = () => configNow().apoio.cursos;
export const isRole = (id) => ROLES.some((r) => r.id === id);

/** Nome do curso, mesmo de um que ainda não tem conteúdo aqui. */
export const courseName = (id) => trainingsNow().find((t) => t.id === id)?.name || role(id)?.name || "Curso";
/** Curso que a loja pediu e ainda não temos: vale o combinado com ela, para ninguém ficar preso. */
const spare = (id) => ({ id, name: courseName(id), minutes: 1, points: ["Ao chegar, peça à loja a orientação desta tarefa.", "Não comece nada que você não sabe fazer com segurança."] });

/** done: já concluído, só para rever. */
export default function WorkerTraining({ roleId, done = false, onClose }) {
  useConfig(); // o curso muda na hora
  const item = trainingsNow().find((t) => t.id === roleId) || spare(roleId);
  const [course, setCourse] = useState(null), [fault, setFault] = useState(null), [lesson, setLesson] = useState(null), has = !!item.lessons?.length, way = wayOf(item), both = way === "ambos", opens = has || (both && !done);
  const load = useCallback(() => { setFault(null); openCourse(item).then(setCourse, setFault); }, [item]);
  useEffect(() => { if (opens) load(); }, [opens, load]);
  const lessons = course?.lessons ?? [], made = done ? lessons.map((l) => l.id) : course?.done ?? [], ready = !has || (course && lessons.every((l) => made.includes(l.id))), at = lessons.findIndex((l) => l.id === lesson);
  const half = both && !done && !!course?.done.includes(APP_PART), turma = !done && (way === "presencial" || half);
  const [read, setRead] = useState(done ? item.points : []);
  const all = ready && read.length === item.points.length;
  const { run, status, problem } = useAction();
  const finish = async (close) => {
    if (!(await run(() => act("finishTraining", finishTraining, item.id)))) return;
    if (!both) courseDone(item.id);
    close();
    if (both) return notify("Parte do aplicativo concluída.");
    notify(role(item.id)?.training ? `Função liberada: ${item.name}.` : "Curso concluído.");
  };
  const pass = async (l, was) => {
    if (!was) { if (!(await run(() => act("finishLesson", finishLesson, item.id, l.id)))) return; setCourse((c) => ({ ...c, done: [...new Set([...c.done, l.id])] })); }
    setLesson(lessons[at + 1]?.id ?? null); // a próxima; depois da última, a lista com o que falta para concluir
  };
  if (at >= 0) return (
    <Sheet title={item.name} onClose={onClose}>
      <Lesson key={lesson} lesson={lessons[at]} area="autonomo" done={made.includes(lesson)} last={at === lessons.length - 1} status={status} onBack={() => setLesson(null)} onDone={(was) => pass(lessons[at], was)} />
      <Problem problem={problem} onRetry={() => pass(lessons[at], false)} />
    </Sheet>
  );
  return (
    <Sheet title={isRole(item.id) ? `Curso: ${item.name}` : item.name} onClose={onClose}>
      {(close) => (
        <>
          <p>{done ? "Você já concluiu. Veja de novo quando quiser." : half ? "Você concluiu a parte do aplicativo. Agora falta o treinamento presencial." : way === "presencial" ? `Este treinamento é presencial. ${has ? "Veja o material antes de ir. " : ""}A função abre quando a equipe confirmar que você concluiu.` : !has ? "Marque cada cuidado depois de ler." : !ready ? "Faça uma aula de cada vez. Dá para parar e continuar depois." : item.points.length ? "Aulas concluídas. Agora marque cada cuidado depois de ler." : "Aulas concluídas. Falta só concluir o curso."}</p>
          {inPerson(item) && !done && <p className={styles.note}>{both && !half ? `Depois do curso, falta o treinamento presencial. Quem dá: ${nameOf(GIVERS, giverOf(item))}.` : `Quem dá o treinamento: ${nameOf(GIVERS, giverOf(item))}.`}</p>}
          {opens && !has && !course && (fault ? <Problem problem={fault} onRetry={load} /> : <p role="status" className={styles.note}>Abrindo o curso...</p>)}
          {has && (course ? <LessonList lessons={lessons} done={made} onOpen={setLesson} /> : fault ? <Problem problem={fault} onRetry={load} /> : <p role="status" className={styles.note}>Abrindo as aulas...</p>)}
          {ready && !turma && (!opens || course) && item.points.map((p) => (
            <Checkbox key={p} checked={read.includes(p)} onChange={(on) => !done && setRead(on ? [...read, p] : read.filter((x) => x !== p))}>{p}</Checkbox>
          ))}
          <Problem problem={problem} onRetry={() => finish(close)} />
          {done ? <Button full variant="secondary" onClick={close}>Fechar</Button> : turma ? <Button full as={Link} href="/autonomo/perfil?aba=cursos&tipo=presencial#turmas" onClick={close}>Ver turmas</Button> : <Button full disabled={!all || (opens && !course)} className={all ? "" : styles.off} status={status} onClick={() => finish(close)}>Concluir curso</Button>}
          {!turma && <p className={styles.note}>Orientação curta{!LIVE && ", de exemplo"}. Não é um curso oficial nem dá certificado.</p>}
        </>
      )}
    </Sheet>
  );
}
