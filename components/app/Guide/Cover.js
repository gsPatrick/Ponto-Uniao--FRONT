"use client";
/** O começo e o fim do guia, na mesma janela das perguntas: a marca de um lado, os passos e os botões do outro. */
import { useEffect, useRef } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import shell from "@/components/app/Terms/Terms.module.css";
import styles from "./Guide.module.css";

/** note: de quem são os dados que aparecem. done: o guia acabou, e cada passo aparece visto. */
export default function Cover({ title, text, head, steps, note, done = false, action, other, onAction, onLeave }) {
  const ref = useRef(null), name = useRef(null);
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); name.current.focus(); return () => el.close(); }, []);
  return (
    <dialog ref={ref} className={`${shell.root} ${styles.cover}`} aria-labelledby="guia-capa" onCancel={(e) => { e.preventDefault(); onLeave(); }}>
      <div className={shell.body}>
        <header className={shell.head}>
          <BrandMark state="join" />
          <div><h2 ref={name} id="guia-capa" tabIndex={-1}>{title}</h2><p>{text}</p></div>
        </header>
        <div className={shell.side}>
          <div className={shell.main}>
            <h3>{head}</h3>
            {note && <p className={styles.note}><Icon name={done ? "user" : "eye"} size={20} />{note}</p>}
            <ol className={`${styles.path} ${done ? styles.seen : ""}`}>{steps.map((s, i) => <li key={s.title} style={{ "--i": i }}><span aria-hidden="true"><Icon name={done ? "check" : s.icon} size={20} /></span>{s.title}</li>)}</ol>
          </div>
          <div className={`${shell.acts} ${styles.stick}`}><Button full onClick={onAction}>{action}</Button><Button full variant="quiet" onClick={onLeave}>{other}</Button></div>
        </div>
      </div>
    </dialog>
  );
}
