"use client";
/** Folhas do Início: meta da semana e emergência. */
import { useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Stepper from "@/components/molecules/Stepper/Stepper";
import EMERGENCY from "@/lib/emergency";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { saveSetting } from "@/services/settings";
import styles from "./Sheets.module.css";

const STEP = 50;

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
