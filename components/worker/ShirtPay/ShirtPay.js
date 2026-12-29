"use client";
/** O Pix da camiseta: o total, o prazo, para onde pagar e o comprovante. A mesma peça na página Camiseta e no primeiro acesso. */
import { useState } from "react";
import PayTo from "@/components/company/PayTo/PayTo";
import FilePick from "@/components/molecules/FilePick/FilePick";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { prazo } from "@/lib/regras-texto/escrever";
import { shirtCost } from "@/lib/shirt";
import { brl } from "@/lib/themes";
import { useRules } from "@/services/rules";
import styles from "@/components/worker/WorkerShirt/WorkerShirt.module.css";

/** { file, setFile, cost(way), to, days }. Com a API, a chave vem da conta; na demonstração, das regras. */
export function usePix() {
  const { values } = useRules(), [{ camisetaPix }] = useSettings(), [file, setFile] = useState(null), mine = values.PAY_TO;
  return { file, setFile, cost: (way) => shirtCost(values, way), to: LIVE ? camisetaPix : mine && Object.values(mine).some(Boolean) ? mine : null, days: [values.SHIRT_DAYS_FROM, values.SHIRT_DAYS_TO] };
}
/** O que vai junto do pedido; nada, quando é de graça. */
export const sendsPix = (pix, way) => { const { total } = pix.cost(way); return total ? { file: pix.file, total } : undefined; };

export default function ShirtPay({ pix, way, tried }) {
  const { price, delivery, total } = pix.cost(way);
  if (!total) return <p>A camiseta é de graça. Prazo: {prazo(...pix.days)} depois do pedido.</p>;
  return (
    <div className={styles.field}>
      <h3>Pague por Pix: {brl(total)}</h3>
      <p>{delivery > 0 && `${brl(price)} da camiseta e ${brl(delivery)} da entrega. `}Prazo: {prazo(...pix.days)} depois que a nossa equipe confirmar o Pix.</p>
      <PayTo to={pix.to} help="/autonomo/configuracoes?topico=ajuda" />
      <FilePick label="Comprovante do Pix" hint="Obrigatório. Em foto ou PDF." value={pix.file} onPick={pix.setFile} fault={tried && !pix.file ? "Anexe o comprovante para pedir a camiseta." : ""} />
    </div>
  );
}
