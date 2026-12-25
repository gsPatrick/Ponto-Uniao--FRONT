"use client";
/** Support: os pedidos de suporte em Ajuda. Cada um abre a própria conversa. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Blank from "@/components/app/Blank/Blank";
import { SupportSheet } from "@/components/app/Settings/Sheets";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useSettings from "@/hooks/useSettings";
import { WHATSAPP } from "@/lib/contact";
import { dayName } from "@/lib/missions";
import Talk from "./Talk";
import { STAGES, isOpen, talkOf, ticketsOf } from "./tickets";
import styles from "./Support.module.css";

const PAGE = 5;
const VIEWS = [{ id: "abertos", name: "Abertos" }, { id: "encerrados", name: "Encerrados" }];

export default function Support() {
  const [settings] = useSettings();
  const [writing, setWriting] = useState(false);
  const [talk, setTalk] = useState("");
  const [view, setView] = useState("abertos");
  const all = ticketsOf(settings);
  const some = all.some((c) => !isOpen(c));
  const list = all.filter((c) => isOpen(c) === (!some || view === "abertos"));
  return (
    <section className={styles.root} aria-label="Pedidos de suporte">
      {all.length ? (
        <>
          <div className={styles.head}>
            <h3>Seus pedidos</h3>
            <Button variant="secondary" onClick={() => setWriting(true)}>Novo pedido</Button>
          </div>
          {some && <div className={styles.views}><Segmented label="Situação dos pedidos" options={VIEWS} value={view} onChange={setView} /></div>}
          {list.length ? (
            <Paged items={list} size={PAGE} label="Páginas de pedidos" reset={view}>{(part) => (
              <ul className={styles.list}>
                {part.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => setTalk(c.key)}>
                      <span className={styles.text}>
                        <strong>{c.assunto}</strong>
                        <span className={styles.last}>{talkOf(c).at(-1)?.texto || "Sem mensagem"}</span>
                        <small>{[c.last && dayName(c.last.slice(0, 10)), c.onde].filter(Boolean).join(". ")}</small>
                      </span>
                      <span className={`${styles.stage} ${styles[c.stage]}`}>{STAGES[c.stage]}</span>
                      <Icon name="next" />
                    </button>
                  </li>
                ))}
              </ul>
            )}</Paged>
          ) : <p className={styles.soft}>{view === "abertos" ? "Nenhum pedido aberto. Os que você encerrou continuam guardados." : "Nenhum pedido encerrado."}</p>}
        </>
      ) : (
        <Blank soft title="Nenhum pedido até agora" text="Conte o que aconteceu. A conversa e a situação do pedido ficam guardadas aqui.">
          <Button onClick={() => setWriting(true)}>Falar com o suporte</Button>
        </Blank>
      )}
      {writing && <SupportSheet kind="suporte" onClose={() => setWriting(false)} />}
      {talk && <Talk ticket={talk} onClose={() => setTalk("")} />}
    </section>
  );
}

/** O número ainda não existe: explica e leva ao caminho que funciona. */
export const WhatsSheet = ({ onWrite, onClose }) => (
  <Sheet title="WhatsApp" onClose={onClose}>
    <p className={styles.number}><Icon name="chat" size={28} /><span><strong>{WHATSAPP.sample}</strong>Número de exemplo</span></p>
    <p>O número do suporte ainda será definido. Por enquanto, nenhuma conversa é aberta por aqui.</p>
    <Button full onClick={onWrite}>Escrever pelo aplicativo</Button>
  </Sheet>
);
