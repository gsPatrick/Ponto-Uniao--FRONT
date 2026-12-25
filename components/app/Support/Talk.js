"use client";
/** Talk: a conversa de um pedido. A pessoa escreve, encerra e reabre; a resposta é de demonstração. */
import { useEffect, useId, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useSettings from "@/hooks/useSettings";
import { dayName } from "@/lib/missions";
import { notify } from "@/lib/notify";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import { STAGES, autoReply, dropTicket, editTicket, findTicket, say, talkOf } from "./tickets";
import styles from "./Support.module.css";

const READ = 1200; // a demonstração "abre" o pedido
const ANSWER = 3800; // e depois responde
const MARK = { enviado: "empty", atendimento: "loading", respondido: "join", encerrado: "rest" };
const when = (em = "") => (em ? `${dayName(em.slice(0, 10))}${em[10] ? `, ${em.slice(11, 16)}` : ""}` : "");

export default function Talk({ ticket: at, onClose }) {
  const id = useId();
  const [settings, , store] = useSettings();
  const [text, setText] = useState("");
  const end = useRef(null);
  const { run, status, problem, clear } = useAction();
  const ticket = findTicket(settings, at);
  const talk = ticket ? talkOf(ticket) : [];
  const closed = ticket?.stage === "encerrado";
  const waiting = !!ticket && !closed && talk.at(-1)?.de !== "suporte";

  // Só responde com a conversa aberta. Fechou antes? Recomeça quando ela abrir de novo.
  const now = useRef();
  now.current = ticket;
  useEffect(() => {
    if (!waiting) return;
    const read = setTimeout(() => editTicket(store, now.current, () => ({ situacao: "atendimento" })), READ);
    const answer = setTimeout(() => say(store, now.current, { de: "suporte", texto: autoReply(now.current), auto: true }, "respondido"), ANSWER);
    return () => { clearTimeout(read); clearTimeout(answer); };
  }, [waiting, talk.length, store]);
  useEffect(() => { if (talk.length > 1) end.current?.scrollIntoView({ block: "nearest" }); }, [talk.length]);

  if (!ticket) return null;
  const send = async () => {
    if (text.trim() && await run(() => act("answerTicket", () => mustSave(say(store, ticket, { de: "voce", texto: text.trim() }, "enviado"))))) setText("");
  };
  const move = async (name, situacao, message) => { if (await run(() => act(name, () => mustSave(editTicket(store, ticket, () => ({ situacao })))))) notify(message); };
  const reopen = () => move("reopenTicket", ticket.conversa?.length ? "respondido" : "enviado", "Pedido reaberto.");
  const drop = async (close) => { if (await run(() => act("dropTicket", () => mustSave(dropTicket(store, ticket))))) { notify("Pedido apagado."); close(); } };
  return (
    <Sheet title={ticket.assunto} onClose={onClose}>
      {(close) => (
        <>
          <div className={styles.now} role="status"><BrandMark key={ticket.stage} state={MARK[ticket.stage]} /><p><strong>{STAGES[ticket.stage]}</strong>{ticket.onde && <span>{ticket.onde}</span>}</p></div>
          <ol className={styles.talk} aria-label="Conversa">
            {talk.map((m, i) => (
              <li key={i} className={m.de === "suporte" ? styles.team : styles.me}>
                <span className="sr-only">{m.de === "suporte" ? "Suporte" : "Você"}: </span>
                <p>{m.texto}</p>
                <small>{[m.auto && "Resposta automática, demonstração", when(m.em)].filter(Boolean).join(". ")}</small>
              </li>
            ))}
            <li ref={end} className={styles.end} aria-hidden="true" />
          </ol>
          {closed ? (
            <div className={styles.acts}>
              <p>Este pedido foi encerrado. Se o problema voltou, é só reabrir.</p>
              <Problem problem={problem} onRefresh={clear} />
              <Button full status={status} onClick={reopen}>Reabrir pedido</Button>
              <button type="button" className={styles.link} onClick={() => drop(close)}>Apagar pedido</button>
            </div>
          ) : (
            <form className={styles.acts} onSubmit={(e) => { e.preventDefault(); send(); }}>
              <label htmlFor={id}>Responder</label>
              <textarea id={id} rows={3} maxLength={800} value={text} onChange={(e) => setText(e.target.value)} />
              {/* encerrado pela equipe enquanto a pessoa escrevia: reabrir mantém o texto */}
              <Problem problem={problem} onRetry={send} onRefresh={clear}>{problem?.code === "encerrado" && <button type="button" onClick={reopen}>Reabrir pedido</button>}</Problem>
              <Button full type="submit" status={status} disabled={!text.trim()} className={text.trim() ? "" : styles.off}>Enviar</Button>
              <button type="button" className={styles.link} onClick={() => move("closeTicket", "encerrado", "Pedido encerrado.")}>Já resolvi, encerrar pedido</button>
              <p className={styles.soft}>Demonstração: a conversa fica neste aparelho e ninguém da equipe recebe ainda.</p>
            </form>
          )}
        </>
      )}
    </Sheet>
  );
}
