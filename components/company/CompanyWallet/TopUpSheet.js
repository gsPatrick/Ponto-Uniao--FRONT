"use client";
/** Adicionar saldo a uma unidade: primeiro quanto, depois o pagamento. made: continua uma recarga já pedida. Na demonstração, o gesto faz o papel do banco. */
import { useCallback, useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Problem from "@/components/app/Problem/Problem";
import { HOLD, Waiting } from "@/components/company/CompanyBills/PaySheet";
import PayWay from "@/components/company/CompanyBills/PayWay";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import { TOPUP, TOPUP_MAX, TOPUP_MIN, fit, isLive, unitName } from "@/lib/bills";
import { actor } from "@/lib/company";
import { brl } from "@/lib/themes";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { chargeTopUp, informPaid, payTopUp } from "@/services/billing";
import styles from "./CompanyWallet.module.css";

const whole = (n) => `R$ ${n.toLocaleString("pt-BR")}`;
/** Só números inteiros: "1500" → "1.500". */
const mask = (v) => { const n = Number(v.replace(/\D/g, "").slice(0, 9)); return n ? n.toLocaleString("pt-BR") : ""; };
const LAST = { valor: "Adicionar saldo", pagar: "Pagar recarga", feito: "Saldo adicionado" };

export default function TopUpSheet({ unit, made, units, company, settings, onClose }) {
  const [to, setTo] = useState(made?.unit || unit);
  const [typed, setTyped] = useState((made?.valor || TOPUP[0]).toLocaleString("pt-BR"));
  const [tried, setTried] = useState(false);
  const [way, setWay] = useState(made?.metodo || settings.pagamento);
  const [charge, setCharge] = useState(null);
  const [held, setHeld] = useState(made?.informadaEm ? made : null); // boleto que alguém daqui já pagou
  const { run, status, problem } = useAction();
  const [step, setStep] = useState(made ? "pagar" : "valor"); // valor | pagar | feito
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const value = Number(typed.replace(/\D/g, ""));
  const ok = value >= TOPUP_MIN && value <= TOPUP_MAX;
  const place = unitName(units)(to);
  const has = company.wallet?.[to] || 0;
  const make = useCallback(async (w) => (made && isLive(made) && made.metodo === w && made.unit === to && made.valor === value ? made : act("chargeTopUp", chargeTopUp, to, value, w)), [made, to, value]);
  const pay = async () => {
    if (!(await run(() => act("payTopUp", payTopUp, held || charge)))) return false;
    timer.current = setTimeout(() => setStep("feito"), HOLD);
  };
  const inform = async (item, on) => {
    if (!(await run(() => act("informPaid", informPaid, item, on)))) return;
    setHeld(on ? { ...item, informadaEm: new Date().toISOString(), informadaPor: actor(settings).nome } : null);
    notify(on ? "Anotado. O saldo entra quando o banco confirmar." : "Certo. A recarga continua para pagar.");
  };
  return (
    <Sheet title={LAST[step]} onClose={onClose}>{(close) => (step === "valor" ? (
      <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (ok) setStep("pagar"); }}>
        {units.length > 1 && <div className={styles.field}><h3>Para qual unidade?</h3><div className={bills.from}><Select label="Unidade" options={units.map((u) => [u.id, u.nome])} value={to} onChange={setTo} /></div></div>}
        <p>{place} tem {brl(has)} agora.</p>
        <div className={styles.field}><h3>Quanto?</h3><Chips label="Valores prontos" options={TOPUP.map((n) => [n, whole(n)])} value={value} onChange={(n) => setTyped(n.toLocaleString("pt-BR"))} /></div>
        <TextField label="Outro valor, em reais" inputMode="numeric" autoComplete="off" value={typed} onChange={(e) => setTyped(mask(e.target.value))} state={tried && !ok ? "error" : "idle"}
          hint={`De ${whole(TOPUP_MIN)} a ${whole(TOPUP_MAX)}, como exemplo.`} error={value > TOPUP_MAX ? `O máximo é ${whole(TOPUP_MAX)}.` : `O mínimo é ${whole(TOPUP_MIN)}.`} />
        <Button full type="submit">Continuar</Button>
      </form>
    ) : step === "pagar" ? (
      <>
        <div className={bills.total}><p className={bills.sum} style={fit(value)}>{brl(value)}</p><p>Para {place}.</p><BrandMark state="empty" /></div>
        {held ? <Waiting charge={held} onUndo={() => inform(held, false)} />
          : <PayWay way={way} onWay={setWay} make={make} who={actor(settings).nome} onCode={setCharge} onStale={close} after="Depois disso, o valor entra no saldo." />}
        {!held && <button type="button" className={styles.link} onClick={() => setStep("valor")}>Mudar unidade ou valor</button>}
        {(held || charge) && <div className={bills.foot}>
          <Problem problem={problem} onRefresh={close} />
          {charge?.metodo === "boleto" && !held && <Button full variant="quiet" status={status} onClick={() => inform(charge, true)}>Já paguei este boleto</Button>}
          <SlideToReserve key={held ? "banco" : "pagar"} net label={held ? "Simular a confirmação" : "Simular pagamento"} doneLabel="Pago" onComplete={pay} />
          <p>Demonstração: arraste para ver o saldo entrar. Nada é cobrado.</p>
        </div>}
      </>
    ) : (
      <div className={bills.paid} role="status">
        <BrandMark state="join" />
        <p className={bills.sum} style={fit(value)}>{brl(value)}</p>
        <p>{place} agora tem {brl(has)}.</p>
        <Button full onClick={close}>Pronto</Button>
      </div>
    ))}</Sheet>
  );
}
