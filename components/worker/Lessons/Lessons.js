"use client";
/** As aulas de um curso, uma de cada vez. A mesma tela para quem faz o curso e para a equipe ver como ficou (preview). */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { KINDS, lessonSay, lessonSrc, paragraphs } from "@/lib/lessons";
import { useRules } from "@/services/rules";
import styles from "./Lessons.module.css";

const Text = ({ children }) => paragraphs(children).map((p, i) => <p key={i} className={styles.text}>{p}</p>);
/** seen: já concluída ou só para ver, então dá para pular. Sem isso, a pessoa volta quando quiser, mas não passa do que já viu. */
function Video({ src, title, seen, onEnd }) {
  const far = useRef(0), [bad, setBad] = useState(0);
  if (bad) return <div className={styles.broken} role="alert"><p>O vídeo não abriu. Confira a internet e tente de novo.</p><Button variant="secondary" onClick={() => setBad(0)}>Tentar de novo</Button></div>;
  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video className={styles.video} src={`${src}#t=0.1`} aria-label={title} controls playsInline preload="metadata" controlsList="nodownload"
      onTimeUpdate={(e) => { const v = e.currentTarget; if (!v.seeking && v.currentTime < far.current + 2) far.current = Math.max(far.current, v.currentTime); }}
      onSeeking={(e) => { const v = e.currentTarget; if (!seen && v.currentTime > far.current + 1) v.currentTime = far.current; }}
      onEnded={(e) => { if (seen || e.currentTarget.duration - far.current < 3) onEnd(); }} onError={() => setBad(1)} />
  );
}
export function Lesson({ lesson: l, area, done, preview, status, last, onBack, onDone }) {
  const { values } = useRules(), [ended, setEnded] = useState(false), src = lessonSrc(l.file, area);
  const holds = l.type === "video" && values.COURSE_VIDEO_WHOLE && !done && !preview && !ended;
  return (
    <article className={styles.lesson}>
      {onBack && <button type="button" className={styles.back} onClick={onBack}><Icon name="back" size={20} />Todas as aulas</button>}
      <h3>{l.title}</h3>
      {l.type === "video" && src && <Video key={src} src={src} title={l.title} seen={done || preview || !values.COURSE_VIDEO_WHOLE} onEnd={() => setEnded(true)} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {l.type === "leitura" && src && <img className={styles.photo} src={src} alt="" />}
      <Text>{l.text}</Text>
      {l.type === "arquivo" && src && <a className={styles.pdf} href={src} target="_blank" rel="noreferrer"><Icon name="doc" size={28} /><span><strong>Abrir o PDF</strong>{l.name}</span><Icon name="next" size={20} /></a>}
      {onDone && (done ? <Button full variant="secondary" onClick={() => onDone(true)}>{last ? "Voltar às aulas" : "Próxima aula"}</Button> : <>
        <Button full disabled={holds} className={holds ? styles.off : ""} status={status} onClick={() => onDone(false)}>Concluir aula</Button>
        {holds && <p className={styles.hint}>O botão libera quando o vídeo terminar.</p>}
      </>)}
    </article>
  );
}
export function LessonList({ lessons, done, onOpen }) {
  const n = lessons.filter((l) => done.includes(l.id)).length, next = lessons.find((l) => !done.includes(l.id))?.id;
  return (
    <div className={styles.course}>
      <div className={styles.progress} role="progressbar" aria-label="Aulas concluídas" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={n} aria-valuetext={`${n} de ${lessons.length}`}>
        <strong>{n} de {lessons.length} {lessons.length === 1 ? "aula" : "aulas"}</strong><span className={styles.track}><span style={{ transform: `scaleX(${n / lessons.length})` }} /></span>
      </div>
      <ol className={styles.list}>
        {lessons.map((l) => { const ok = done.includes(l.id); return (
          <li key={l.id}><button type="button" className={l.id === next ? styles.next : ""} onClick={() => onOpen(l.id)}>
            <span className={`${styles.mark} ${ok ? styles.ok : ""}`} aria-hidden="true"><Icon name={ok ? "check" : KINDS[l.type].icon} size={22} /></span>
            <span className={styles.name}><strong>{l.title}</strong>{lessonSay(l)}{ok && ", concluída"}</span><Icon name="next" size={18} />
          </button></li>
        ); })}
      </ol>
    </div>
  );
}
