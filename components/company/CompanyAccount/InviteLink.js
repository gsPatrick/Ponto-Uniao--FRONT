"use client";
/** O convite de um gestor: copiar o endereço ou abrir como a pessoa abriria. O endereço leva só o código, nunca nome ou e-mail. */
import { useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { LIVE } from "@/lib/api";
import { dayOf } from "@/lib/bills";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { inviteLink } from "@/services/company";
import styles from "./Panels.module.css";

/** until: até quando vale. onResend: cria outro endereço, e o de antes deixa de valer. */
export default function InviteLink({ id, until, onResend, status }) {
  const late = until && new Date(until) < new Date();
  const path = inviteLink(id, until); // com a API, chega logo depois; vazio, só reenviando
  const [link, setLink] = useState(path);
  useEffect(() => { setLink(path && `${window.location.origin}${path}`); }, [path]);
  const copy = async () => {
    if (!link) return notify("O endereço não chegou. Reenvie o convite para criar outro.");
    try { await navigator.clipboard.writeText(link); notify("Convite copiado."); } catch { notify("Não deu para copiar. Selecione o endereço."); }
  };
  if (late) return (
    <div className={styles.invite}>
      <p>Este convite venceu em {shortDate(dayOf(until))} e não abre mais. Crie outro e mande para a pessoa.</p>
      <Button full status={status} onClick={onResend}>Reenviar convite</Button>
    </div>
  );
  return (
    <div className={styles.invite}>
      <p>Mande este endereço para a pessoa. Com ele, ela cria a senha e entra.{until && ` Vale até ${shortDate(dayOf(until))}.`}</p>
      <p className={styles.address}>{link}</p>
      <Button full onClick={copy}>Copiar convite</Button>
      {!LIVE && <Button full variant="secondary" href={path}>Abrir convite (demonstração)</Button>}
      {onResend && <button type="button" className={styles.link} aria-disabled={status === "loading" || undefined} onClick={onResend}>Reenviar convite</button>}
    </div>
  );
}
