"use client";
/** Pagar uma fatura por boleto ou Pix. Na demonstração, o gesto faz o papel do banco. */
import { useCallback, useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { dayOf, deadline, fit } from "@/lib/bills";
import { FREE, freesNow } from "@/lib/blocked";
import { actor } from "@/lib/company";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { chargeBill, informPaid, payBill } from "@/services/billing";
import { getSnapshot } from "@/services/missions";
import PayWay from "./PayWay";
import styles from "./CompanyBills.module.css";

export const HOLD = 900; // o gesto termina antes de a folha mudar

/** O boleto já foi pago, segundo alguém daqui, e o banco ainda não confirmou. onUndo: foi engano. */
export function Waiting({ charge, children, onUndo }) {
  return (
    <div className={styles.code}>
      <p><strong>Não pague de novo.</strong> {charge.informadaPor} informou em {shortDate(dayOf(charge.informadaEm))} que já pagou {charge.daEquipe ? "esta fatura. A nossa equipe está conferindo." : "este boleto. O banco costuma levar até dois dias úteis para confirmar."}</p>
      {children}
      <button type="button" className={styles.undo} onClick={onUndo}>Ainda não foi pago</button>
    </div>
  );
}

export default function PaySheet({ bill: b, settings, onReceipt, onClose }) {
  const [, , store] = useSettings();
  const [way, setWay] = useState(settings.pagamento);
  const [charge, setCharge] = useState(null);
  const { run, status, problem } = useAction();
  const paid = b.state === "paga";
  const [done, setDone] = useState(paid);
  // Pago aqui, por outro gestor ou pelo aviso do banco: a folha espera o gesto terminar e mostra o recibo.
  useEffect(() => { if (!paid) return; const t = setTimeout(() => setDone(true), HOLD); return () => clearTimeout(t); }, [paid]);
  // Boleto que alguém daqui já pagou. Ao confirmar, continua na tela até o gesto terminar.
  const wait = useRef(null);
  if (!paid) wait.current = b.waiting ? b.cobranca : null;
  const held = wait.current;
  const make = useCallback((w) => act("chargeBill", chargeBill, b.id, w, { due: b.due, name: b.key.replace("-", " ") }), [b.id, b.due, b.key]);
  const pay = (w) => run(async () => {
    await act("payBill", payBill, b.id, w);
    // Conta bloqueada por dívida volta sozinha quando não sobra fatura vencida. A que a equipe bloqueou, não.
    const { company, day } = getSnapshot();
    if (!freesNow(company.invoices, store.get(), day)) return;
    store.save(FREE);
    notify("Conta liberada. Você já pode publicar.");
  });
  const inform = async (made, on) => { if (await run(() => act("informPaid", informPaid, made, on))) notify(on ? made.daEquipe ? "Anotado. Avisamos quando a nossa equipe confirmar." : "Anotado. Avisamos quando o banco confirmar." : "Certo. A fatura continua para pagar."); };
  if (paid && done) return (
    <Sheet title="Fatura paga" onClose={onClose}>{(close) => (
      <div className={styles.paid}>
        <BrandMark state="join" />
        <p className={styles.sum} style={fit(b.total)}>{brl(b.total)}</p>
        <p>{b.name}, por {b.method}, em {shortDate(b.paidOn)}.</p>
        <Button full onClick={onReceipt}>Ver comprovante</Button>
        <Button full variant="quiet" onClick={close}>Fechar</Button>
      </div>
    )}</Sheet>
  );
  return (
    <Sheet title="Pagar fatura" onClose={onClose}>{(close) => (
      <>
        <div className={styles.total}><p className={styles.sum} style={fit(b.total)}>{brl(b.total)}</p><p>{b.name}. {deadline(b)}.</p><BrandMark state="empty" /></div>
        {held ? <Waiting charge={held} onUndo={() => inform(held, false)} />
          : <PayWay way={way} onWay={setWay} make={make} who={actor(settings).nome} onCode={setCharge} onStale={close} after="Depois disso, a fatura aparece como paga." />}
        {(held || charge || paid) && <div className={styles.foot}>
          <Problem problem={problem} onRefresh={close} />
          {!held && charge?.daEquipe && <Button full status={status} onClick={() => inform(charge, true)}>Já paguei</Button>}
          {!held && !charge?.daEquipe && charge?.metodo === "boleto" && <Button full variant="quiet" status={status} onClick={() => inform(charge, true)}>Já paguei este boleto</Button>}
          {!LIVE && <SlideToReserve key={held ? "banco" : "pagar"} net label={held ? "Simular a confirmação" : "Simular pagamento"} doneLabel="Paga" onComplete={() => pay(held ? held.metodo : way)} />}
          {!LIVE && <p>Demonstração: arraste para ver a fatura paga. Nada é cobrado.</p>}
        </div>}
      </>
    )}</Sheet>
  );
}
