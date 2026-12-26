"use client";
/** A publicação inteira, com os comentários do mais antigo para o mais novo. */
import { useId, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { wrongText } from "@/lib/community";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { comment } from "@/services/community";
import Post, { Reply } from "./Post";
import { Text } from "./Forms";
import styles from "./Talk.module.css";

export default function PostSheet({ post, config: c, write, onJoin, onPerson, onMore, onClose, ...rest }) {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState("");
  const send = useAction();
  const id = useId();
  const go = async () => {
    if (onJoin) return onJoin();
    const bad = wrongText(text, c.limites.comentario);
    setWrong(bad);
    if (bad || !(await send.run(() => act("commentPost", comment, post.id, text)))) return;
    setText("");
    notify(c.comentarioPassaAntes ? "Comentário enviado. A equipe lê antes de aparecer." : "Comentário publicado.");
  };
  return (
    <Sheet title="Conversa" onClose={onClose}>
      <Post {...rest} post={post} write={write} full onJoin={onJoin} onPerson={() => onPerson(post.autor.id)} onMore={() => onMore(post)} />
      <section className={styles.replies} aria-labelledby={id}>
        <h3 id={id}>Comentários</h3>
        {post.comentarios.length ? (
          <Paged items={post.comentarios} size={10} more label="Comentários">{(part) => <ul>{part.map((r) => <Reply key={r.id} reply={r} write={write} onJoin={onJoin} onPerson={() => onPerson(r.autor.id)} onMore={() => onMore(r)} />)}</ul>}</Paged>
        ) : <p className={styles.note}>Nenhum comentário ainda.</p>}
      </section>
      {write && (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); go(); }}>
          <Text label="Seu comentário" rows={2} max={c.limites.comentario} value={text} wrong={wrong} onChange={(v) => { setText(v); setWrong(""); }} />
          <Problem problem={send.problem} onRetry={go} />
          <Button type="submit" status={send.status} full>Comentar</Button>
        </form>
      )}
    </Sheet>
  );
}
