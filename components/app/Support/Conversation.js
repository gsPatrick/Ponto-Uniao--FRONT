"use client";
/**
 * Conversation: as mensagens de um pedido, com os anexos. Serve às duas áreas e ao painel.
 *   messages: [{ de, texto, em, auto, anexos: [{ id, tipo, nome, tamanho }] }], como talkOf devolve
 *   me:       qual `de` é de quem está olhando e fica à direita: "voce" nas áreas, "suporte" no painel
 *   names:    { voce, suporte }. visible mostra o nome em cada mensagem; sem ele, só o leitor de tela lê
 */
import { useEffect, useRef } from "react";
import { dayName } from "@/lib/missions";
import Attachments from "./Attachments";
import styles from "./Support.module.css";

const when = (em = "") => (em ? `${dayName(em.slice(0, 10))}${em[10] ? `, ${em.slice(11, 16)}` : ""}` : "");
export default function Conversation({ messages, me = "voce", names = { voce: "Você", suporte: "Suporte" }, visible = false }) {
  const end = useRef(null);
  useEffect(() => { if (messages.length > 1) end.current?.scrollIntoView({ block: "nearest" }); }, [messages.length]);
  return (
    <ol className={styles.talk} aria-label="Conversa">
      {messages.map((m, i) => (
        <li key={i} className={m.de === me ? styles.me : styles.team}>
          {visible ? <strong className={styles.who}>{names[m.de]}</strong> : <span className="sr-only">{names[m.de]}: </span>}
          {m.texto && <p>{m.texto}</p>}
          <Attachments items={m.anexos} details={[["Enviado por", names[m.de]], ["Quando", when(m.em)]].filter(([, v]) => v)} />
          <small>{[m.auto && "Resposta automática, demonstração", when(m.em)].filter(Boolean).join(". ")}</small>
        </li>
      ))}
      <li ref={end} className={styles.end} aria-hidden="true" />
    </ol>
  );
}
