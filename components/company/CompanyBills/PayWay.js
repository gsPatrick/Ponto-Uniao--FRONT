"use client";
/**
 * A forma de pagar e o código dela. Serve para a fatura e para o saldo.
 *
 * make(way)   pede o código ao banco; o mesmo pedido devolve o mesmo código enquanto ele vale
 * onCode      recebe a cobrança quando ela chega, e null quando não há código que sirva
 * onStale     a situação mudou (outra pessoa pagou): fecha e mostra como ficou
 */
import { useCallback, useEffect, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import PayTo from "@/components/company/PayTo/PayTo";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useAction from "@/hooks/useAction";
import { chargeUntil, dayOf, isLive } from "@/lib/bills";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import styles from "./CompanyBills.module.css";

export const WAYS = [{ id: "boleto", name: "Boleto" }, { id: "pix", name: "Pix" }];
const HOW = {
  boleto: ["Copie o código e pague no aplicativo do seu banco.", "O banco costuma levar até dois dias úteis para avisar."],
  pix: ["Copie o código e cole em Pix Copia e Cola, no aplicativo do seu banco.", "O pagamento aparece aqui em instantes."],
};
const LONGEST = 2 ** 31 - 1; // o maior tempo que o navegador sabe esperar

function Code({ way, make, after, who, onCode, onStale }) {
  const { run, status, problem } = useAction();
  const [charge, setCharge] = useState(null);
  const [, look] = useState(0);
  const load = useCallback(() => run(async () => setCharge(await make(way))), [run, make, way]);
  useEffect(() => { load(); }, [load]);
  const live = isLive(charge);
  useEffect(() => { onCode(live ? charge : null); return () => onCode(null); }, [live, charge, onCode]);
  // O código vence com a folha aberta.
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(() => look((n) => n + 1), Math.min(LONGEST, new Date(charge.venceEm) - Date.now() + 500));
    return () => clearTimeout(t);
  }, [live, charge]);
  const copy = async () => { try { await navigator.clipboard.writeText(charge.codigo); notify("Código copiado."); } catch { notify("Não deu para copiar."); } };
  if (problem) return <Problem problem={problem} onRetry={load} onRefresh={onStale} />;
  if (!charge) return status === "loading" && <p className={styles.asking} role="status"><BrandMark state="loading" />Pedindo o código ao banco</p>;
  if (!live) return (
    <div className={styles.code}>
      <p><strong>Este código venceu.</strong> Se você já pagou com ele, não pague de novo: o banco ainda vai avisar.</p>
      <Button full variant="secondary" status={status} onClick={load}>Gerar outro código</Button>
    </div>
  );
  // Sem banco no meio: a chave é a do Ponto União, e a nossa equipe confere.
  if (charge?.daEquipe) return <div className={styles.way}><PayTo to={charge.pix} /><p className={styles.soft}>Depois de pagar, avise aqui. A nossa equipe confere e a fatura aparece como paga.</p></div>;
  const old = dayOf(charge.criadaEm) !== today();
  return (
    <div className={styles.way}>
      <p>{HOW[way][0]}</p>
      <div className={styles.code}><code>{charge.codigo}</code><Button variant="secondary" full onClick={copy}>Copiar código</Button></div>
      <p className={styles.soft}>{chargeUntil(charge)}. {(old || charge.por !== who) && `Gerado por ${charge.por}, em ${shortDate(dayOf(charge.criadaEm))}. `}{HOW[way][1]}{way === "boleto" && ` ${after}`}</p>
    </div>
  );
}

export default function PayWay({ way, onWay, ...rest }) {
  return (
    <>
      <Segmented label="Forma de pagamento" options={WAYS} value={way} onChange={onWay} />
      <Code key={way} way={way} {...rest} />
    </>
  );
}
