"use client";
/** Folhas do Início: avisos, meta da semana e emergência. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Stepper from "@/components/molecules/Stepper/Stepper";
import EMERGENCY from "@/lib/emergency";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { saveSetting } from "@/services/settings";
import styles from "./Sheets.module.css";

const STEP = 50;
const PAGE = 10;

/** `fresh` são os que ainda não tinham sido vistos quando a folha abriu. `onTurnOn` só vem com o sino desligado nas configurações. */
export function NoticesSheet({ area, list, fresh, onTurnOn, onMission, onClose }) {
  return (
    <Sheet title="Avisos" onClose={onClose}>
      {list.length > 0 && (
        <Paged items={list} size={PAGE} label="Páginas de avisos">{(part, page) => <ul key={page} className={styles.list}>
          {part.map((n, i) => {
            const body = <><BrandMark state={fresh.includes(n.id) ? "join" : "empty"} /><span><strong>{n.title}</strong>{n.text}</span>{(n.mission || n.href) && <Icon name="next" />}</>;
            return <li key={n.id} style={{ "--i": i }}>{n.mission ? <button type="button" onClick={() => onMission(n.mission)}>{body}</button> : n.href ? <Link href={n.href}>{body}</Link> : <div>{body}</div>}</li>;
          })}
        </ul>}</Paged>
      )}
      {onTurnOn ? <><p><strong>O sino está desligado.</strong> Enquanto isso, só os avisos de segurança, dinheiro e dados pessoais aparecem aqui.</p><Button full onClick={onTurnOn}>Ligar o sino</Button></>
        : !list.length && <p>Nenhum aviso por aqui.</p>}
      <Link href={`/${area}/configuracoes?topico=avisos`} className={styles.link}>Escolher o que receber</Link>
    </Sheet>
  );
}

export function GoalSheet({ value, onClose }) {
  const [n, setN] = useState(Math.max(1, Math.round(value / STEP)));
  return (
    <Sheet title="Meta da semana" onClose={onClose}>
      {(close) => (
        <>
          <p>Quanto você quer ganhar por semana? É só para você acompanhar.</p>
          <Stepper label="Sua meta" value={n} text={brl(n * STEP)} min={1} max={60} onChange={setN} less={`Menos ${brl(STEP)}`} more={`Mais ${brl(STEP)}`} />
          <Button full onClick={() => { saveSetting("meta", n * STEP); notify("Meta salva."); close(); }}>Salvar meta</Button>
        </>
      )}
    </Sheet>
  );
}

export const SosSheet = ({ name, phone, contact = true, onClose }) => (
  <Sheet title="Emergência" onClose={onClose}>
    <p>Primeiro, saia do perigo. Depois, ligue.</p>
    <ul className={styles.sos}>
      {EMERGENCY.map((e) => <li key={e.id}><a href={`tel:${e.number}`}><strong>{e.number}</strong><span><b>{e.name}</b>{e.text}</span><Icon name="phone" size={24} /></a></li>)}
    </ul>
    {contact && (phone
      ? <Button full variant="secondary" className={styles.call} href={`tel:${phone.replace(/\D/g, "")}`}>Ligar para {name || "seu contato"}</Button>
      : <Link href="/autonomo/perfil#dados" className={styles.link}>Cadastrar um contato de emergência</Link>)}
  </Sheet>
);
