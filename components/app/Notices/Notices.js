"use client";
/** A folha do sino, igual nas três áreas. O aviso só sai quando a pessoa abre ou marca como visto, e continua em "Já vistos". */
import { useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import sand from "@/lib/sand";
import { splitSeen } from "@/lib/seen";
import styles from "./Notices.module.css";

const PAGE = 10, num = (n) => n.toLocaleString("pt-BR");
/** A linha vazia fecha devagar, para a de baixo subir sem pulo. */
const fold = (li) => li.animate?.([{ height: `${li.offsetHeight}px`, marginBottom: "0px" }, { height: "0px", marginBottom: "-10px" }], { duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" }).finished.catch(() => {});

/** A seta fica presa à última palavra: nunca cai sozinha na linha de baixo. */
const Title = ({ text }) => { const at = text.lastIndexOf(" ") + 1; return <>{text.slice(0, at)}<span className={styles.end}>{text.slice(at)}<Icon name="next" size={18} /></span></>; };

/** seen: os ids já vistos. onSeen(ids): guarda mais estes. onTurnOn só vem com o sino desligado nas configurações. */
export default function Notices({ area, list, seen, onSeen, onTurnOn, onMission, onClose }) {
  const [old, setOld] = useState(false), [leaving, setLeaving] = useState([]), root = useRef(null);
  const [news, past] = splitSeen(list, seen), show = old ? past : list.filter((n) => leaving.includes(n.id) || news.includes(n));
  const mark = async (ids) => {
    const box = root.current, rows = [...box.querySelectorAll("li[data-id]")].filter((li) => ids.includes(li.dataset.id)), gone = rows.map((li) => li.dataset.id), held = rows.length === 1 && rows[0].contains(document.activeElement); // o cartão que sai perde o foco
    setLeaving((l) => [...l, ...gone]); onSeen(ids); // guarda antes: fechar a folha no meio não perde
    await sand(rows.map((li) => li.firstChild), box.closest("dialog")); await Promise.all(rows.map(fold));
    const next = held && (rows[0].nextElementSibling || rows[0].previousElementSibling)?.querySelector("[data-check]");
    setLeaving((l) => l.filter((id) => !gone.includes(id)));
    if (next) next.focus({ preventScroll: true }); else if (rows.length && box.isConnected && !box.contains(document.activeElement)) box.focus({ preventScroll: true });
  };
  return (
    <Sheet title="Avisos" onClose={onClose}>
      <div ref={root} tabIndex={-1} className={styles.root}>
        {(news.length > 0 || leaving.length > 0 || old) && <div className={styles.head}><p aria-live="polite">{old ? `${num(past.length)} já ${past.length === 1 ? "visto" : "vistos"}` : `${num(news.length)} ${news.length === 1 ? "novo" : "novos"}`}</p>
          {old ? <button type="button" onClick={() => setOld(false)}>Ver os novos</button> : <button type="button" disabled={!news.length} onClick={() => mark(news.map((n) => n.id))}><Icon name="check" size={20} />{news.length === 1 && !leaving.length ? "Marcar como visto" : "Marcar todos"}</button>}</div>}
        {show.length > 0 && (
          <Paged items={show} size={PAGE} reset={String(old)} label="Páginas de avisos">{(part, page) => <ul key={`${old}${page}`} className={styles.list}>
            {part.map((n, i) => {
              const away = leaving.includes(n.id), read = () => !old && onSeen([n.id]);
              const body = <><BrandMark state={old ? "empty" : "join"} /><span><strong>{n.mission || n.href ? <Title text={n.title} /> : n.title}</strong>{n.text}</span></>;
              return (
                <li key={n.id} data-id={n.id} style={{ "--i": i }}><div className={styles.card} inert={away ? "" : undefined}>
                  {n.mission ? <button type="button" className={styles.open} onClick={() => { read(); onMission(n.mission); }}>{body}</button> : n.href ? <Link className={styles.open} href={n.href} onClick={read}>{body}</Link> : <div className={styles.open}>{body}</div>}
                  {!old && <button type="button" data-check className={styles.check} aria-label={`Marcar como visto: ${n.title}`} title="Marcar como visto" onClick={() => mark([n.id])}><Icon name="check" size={22} /></button>}
                </div></li>
              );
            })}
          </ul>}</Paged>
        )}
        {onTurnOn && <><p><strong>O sino está desligado.</strong> Enquanto isso, só os avisos de segurança, dinheiro e dados pessoais aparecem aqui.</p><Button full onClick={onTurnOn}>Ligar o sino</Button></>}
        {!show.length && !onTurnOn && <div className={styles.none}><BrandMark state="join" /><p><strong>{list.length ? "Tudo visto" : "Nenhum aviso por aqui"}</strong>{list.length ? "Quando chegar um aviso novo, ele aparece aqui." : "Quando algo precisar de você, aparece aqui."}</p></div>}
        <div className={styles.foot}>
          {!old && past.length > 0 && !leaving.length && <button type="button" onClick={() => setOld(true)}>Já vistos ({num(past.length)})</button>}
          <Link href={`/${area}/configuracoes?topico=avisos`}>Escolher o que receber</Link>
        </div>
      </div>
    </Sheet>
  );
}
