"use client";
/** Uma aula do curso: escolhe o tipo, dá o nome, escreve ou anexa, e vê como a pessoa vai ver. */
import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import FilePick from "@/components/molecules/FilePick/FilePick";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import TextField from "@/components/molecules/TextField/TextField";
import { Lesson } from "@/components/worker/Lessons/Lessons";
import { textProblem } from "@/lib/admin/textCheck";
import { fileSize } from "@/lib/file";
import { clock, KINDS, LESSON_LIMITS, lessonProblem, lessonSrc } from "@/lib/lessons";
import { sendLesson } from "@/services/admin/aulas";
import { useRules } from "@/services/rules";
import styles from "./Lessons.module.css";
import system from "./System.module.css";

function VideoPick({ value, sending, fault, onPick, onRetry }) {
  const { values } = useRules(), pct = sending ? Math.round(sending.step * 100) : 0;
  const pick = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) onPick(f); };
  if (sending) return <div className={styles.sending} role="progressbar" aria-label="Enviando o vídeo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><strong>Enviando o vídeo: {pct}%</strong><span>{sending.name}, {fileSize(sending.size)}. Deixe esta tela aberta.</span><span className={styles.track}><span style={{ transform: `scaleX(${sending.step})` }} /></span></div>;
  return (
    <div className={styles.video}>
      {value.file && <video key={value.file} src={`${lessonSrc(value.file, "admin")}#t=0.1`} controls playsInline preload="metadata" aria-label="Vídeo desta aula" />}
      <label className={styles.drop} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onPick(f); }}>
        <input type="file" accept="video/mp4,video/quicktime,.mp4,.mov" className="sr-only" onChange={pick} />
        <Icon name={value.file ? "turn" : "play"} size={24} /><span><strong>{value.file ? "Trocar o vídeo" : "Escolher o vídeo"}</strong>{value.file ? [value.name, value.seconds && clock(value.seconds)].filter(Boolean).join(", ") : `MP4 ou MOV, até ${values.COURSE_VIDEO_MB} MB.`}</span>
      </label>
      {fault && <p className={styles.fault} role="alert">{fault}{onRetry && <button type="button" className={system.link} onClick={onRetry}>Tentar de novo</button>}</p>}
    </div>
  );
}
/** old: a aula de antes, ou nada para uma nova. onSave recebe a aula inteira. */
export default function LessonForm({ old, id, rules, onSave, onRemove, onBack }) {
  const [l, setL] = useState(old ?? { id, type: "", title: "", text: "" }), [sending, setSending] = useState(null), [fault, setFault] = useState(null), [odd, setOdd] = useState(false), [look, setLook] = useState(false), [tried, setTried] = useState(false);
  const stop = useRef(null), area = useId(), put = (p) => setL((x) => ({ ...x, ...p }));
  useEffect(() => () => stop.current?.abort(), []);
  const check = (t, max) => textProblem(t, { ...rules, max }), wrong = l.type && lessonProblem(l, check), badText = (l.type === "leitura" || l.text) && check(l.text ?? "", LESSON_LIMITS.text);
  const attach = async (kind, picked) => {
    const mine = new AbortController(), file = picked.file ?? picked; stop.current?.abort(); stop.current = mine;
    setFault(null); setOdd(false); setSending({ name: file.name, size: file.size, step: 0 });
    try {
      const { odd: risky, ...got } = await sendLesson(kind, picked, { signal: mine.signal, onStep: (step) => !mine.signal.aborted && setSending((s) => s && { ...s, step }) });
      if (!mine.signal.aborted) { put(got); setOdd(!!risky); }
    } catch (e) { if (!mine.signal.aborted) setFault({ text: e.message, again: e.code !== "arquivo" ? () => attach(kind, picked) : null }); }
    if (!mine.signal.aborted) setSending(null);
  };
  const save = () => { setTried(true); if (wrong || sending) return; const { text, name, seconds, file, ...rest } = l; onSave({ ...rest, title: l.title.trim(), ...(text?.trim() && { text: text.trim() }), ...(file && { file, ...(name && { name }), ...(seconds && { seconds }) }) }); };
  const back = <button type="button" className={system.link} onClick={onBack}><Icon name="back" size={18} />Voltar ao curso</button>;
  if (!l.type) return (
    <>{back}<p className={system.say}>O que você quer pôr nesta aula?</p>
      <div className={styles.kinds}>{Object.entries(KINDS).map(([k, v]) => <button key={k} type="button" onClick={() => put({ type: k })}><span className={styles.icon}><Icon name={v.icon} size={28} /></span><span><strong>{v.name}</strong>{v.text}</span><Icon name="next" size={20} /></button>)}</div></>
  );
  if (look) return <><button type="button" className={system.link} onClick={() => setLook(false)}><Icon name="edit" size={18} />Voltar a editar</button><Lesson lesson={{ ...l, title: l.title || "Sem nome" }} area="admin" preview /></>;
  return (
    <>
      {back}
      <TextField label="Nome da aula" value={l.title} maxLength={LESSON_LIMITS.title} placeholder={l.type === "video" ? "Como abrir o caixa" : "Antes de começar"} state={(tried || l.title) && check(l.title, LESSON_LIMITS.title) ? "error" : "idle"} error={check(l.title, LESSON_LIMITS.title)} onChange={(e) => put({ title: e.target.value })} />
      {l.type === "video" && <VideoPick value={l} sending={sending} fault={fault?.text || (tried && !l.file && "Anexe o vídeo.")} onRetry={fault?.again} onPick={(f) => attach("video", f)} />}
      {odd && <p className={styles.warn} role="status">Este vídeo está em um formato que alguns celulares não abrem. No iPhone, em Ajustes, Câmera, Formatos, escolha “Mais Compatível” e grave de novo. Ou salve como MP4 comum.</p>}
      {l.type === "arquivo" && <FilePick label="PDF da aula" accept="application/pdf" hint="Só PDF." value={sending ? { name: sending.name, size: sending.size } : null} sent={!!l.file} busy={!!sending} missing={tried && !l.file} fault={fault?.text} onRetry={fault?.again} onPick={(p) => attach("arquivo", p)} />}
      <div className={styles.write}>
        <label htmlFor={area}>{l.type === "leitura" ? "O que a pessoa lê" : "Explicação, se quiser"}</label>
        <textarea id={area} rows={l.type === "leitura" ? 12 : 4} maxLength={LESSON_LIMITS.text} value={l.text ?? ""} aria-invalid={!!((tried || l.text) && badText)} aria-describedby={`${area}n`} onChange={(e) => put({ text: e.target.value })} />
        <p id={`${area}n`} role={(tried || l.text) && badText ? "alert" : undefined} className={(tried || l.text) && badText ? styles.bad : ""}>{((tried || l.text) && badText) || "Pule uma linha para começar outro parágrafo."}</p>
      </div>
      {l.type === "leitura" && <>
        <PhotoPick label="Foto da aula, se quiser" hint="JPG, PNG ou WEBP." value={l.file ? { src: lessonSrc(l.file, "admin") } : null} onPick={(p) => attach("foto", p)} />
        {sending && <p className={system.say} role="status">Enviando a foto...</p>}{fault && <p className={styles.fault} role="alert">{fault.text}{fault.again && <button type="button" className={system.link} onClick={fault.again}>Tentar de novo</button>}</p>}
        {l.file && !sending && <button type="button" className={system.link} onClick={() => put({ file: undefined, name: undefined })}><Icon name="close" size={18} />Tirar a foto</button>}
      </>}
      <button type="button" className={system.link} disabled={!!sending} onClick={() => setLook(true)}><Icon name="eye" size={18} />Ver como a pessoa vê</button>
      {onRemove && <button type="button" className={system.link} onClick={onRemove}><Icon name="close" size={18} />Tirar esta aula</button>}
      <Button full disabled={!!sending} className={sending || wrong ? styles.off : ""} onClick={save}>{old ? "Guardar aula" : "Pôr no curso"}</Button>
    </>
  );
}
