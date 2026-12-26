"use client";
/** Uma publicação. No mural o texto longo fica curto; `full` mostra inteiro. */
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import { useState } from "react";
import useAction from "@/hooks/useAction";
import useSaver from "@/hooks/useSaver";
import Problem from "@/components/app/Problem/Problem";
import { ago } from "@/lib/community";
import { count } from "@/lib/missions";
import { act } from "@/services/act";
import { givePoint } from "@/services/community";
import Point, { Total } from "./Point";
import styles from "./Talk.module.css";

export function Who({ who, when, note, onPerson, onMore }) {
  const saver = useSaver();
  return (
    <div className={styles.who}>
      <button type="button" className={styles.person} onClick={onPerson}><Avatar name={who.nome} src={saver ? undefined : who.foto} /><span><strong>{who.eu ? `${who.nome} (você)` : who.nome}<Total n={who.pontos} /></strong>{[ago(when), note].filter(Boolean).join(", ")}</span></button>
      <button type="button" className={styles.more} aria-label={`Opções da mensagem de ${who.nome}`} onClick={onMore}><i /><i /><i /></button>
    </div>
  );
}
/** onJoin: a pessoa ainda não entrou, e o toque abre a entrada. Sem escrever, só dá para tirar o ponto que ela deu. */
export function usePoint(p, write, onJoin) {
  const mark = useAction(), can = !p.autor.eu && (write || p.meuPonto);
  return [can ? () => (onJoin && !p.meuPonto ? onJoin() : mark.run(() => act("givePoint", givePoint, p.id, !p.meuPonto))) : null, mark.problem];
}
/** Economizando internet, a foto espera o toque. */
function Photo({ src, who }) {
  const saver = useSaver(), [asked, setAsked] = useState(false);
  if (saver && !asked) return <button type="button" className={styles.unloaded} onClick={() => setAsked(true)}><Icon name="download" size={20} />Carregar foto</button>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.photo} src={src} alt={`Foto que ${who} publicou`} />;
}
export default function Post({ post: p, subject, write, full, onJoin, onOpen, onPerson, onMore }) {
  const [give, problem] = usePoint(p, write, onJoin);
  return (
    <article className={styles.post}>
      <Who who={p.autor} when={p.em} note={subject} onPerson={onPerson} onMore={onMore} />
      <p className={`${styles.words} ${full ? "" : styles.clamp}`}>{p.texto}</p>
      {p.foto && <Photo src={p.foto} who={p.autor.eu ? "você" : p.autor.nome} />}
      <div className={styles.acts}>
        <Point item={p} give={give} />
        {!full && <button type="button" className={styles.talk} onClick={onOpen}><Icon name="chat" size={20} />{p.comentarios.length ? count(p.comentarios.length, "comentário", "comentários") : write ? "Comentar" : "Abrir"}</button>}
      </div>
      <Problem problem={problem} />
    </article>
  );
}
export function Reply({ reply: r, write, onJoin, onPerson, onMore }) {
  const [give, problem] = usePoint(r, write, onJoin);
  return <li><Who who={r.autor} when={r.em} onPerson={onPerson} onMore={onMore} /><p className={styles.words}>{r.texto}</p><Point item={r} give={give} /><Problem problem={problem} /></li>;
}
