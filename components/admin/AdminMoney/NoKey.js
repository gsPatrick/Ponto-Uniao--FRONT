"use client";
/** Sem a chave Pix cadastrada, a empresa pede a recarga e não sabe para onde pagar. No automático, quem recebe é a Efí. */
import Link from "next/link";
import { Alert } from "@/components/admin/Kit";
import { useRules } from "@/services/rules";
import styles from "./Money.module.css";

export default function NoKey() {
  const { values } = useRules();
  if (values.PAY_TO?.chave || values.MONEY_MODE === "automatico") return null;
  return (
    <div className={styles.noKey}>
      <Alert title="Falta a sua chave Pix"><p>Sem ela, a empresa pede a recarga e não sabe para onde pagar.</p><Link className={styles.noKeyLink} href="/admin/sistema?topico=taxas#chave">Cadastrar a chave</Link></Alert>
    </div>
  );
}
