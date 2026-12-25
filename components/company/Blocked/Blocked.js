"use client";
/**
 * Empresa bloqueada por falta de pagamento (settings.conta === "bloqueada").
 *
 * isBlocked(settings)  verdadeiro enquanto a conta não pode publicar
 * BlockedBar           faixa para o alto das telas; tocar abre tudo em uma folha
 * BlockedPanel         o mesmo conteúdo dentro da página, no lugar do que parou
 * Pagar a fatura devolve a conta a "ativa" (PaySheet). O prazo até bloquear é decisão do cliente.
 */
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Papers from "@/components/company/CompanyBills/Papers";
import PaySheet from "@/components/company/CompanyBills/PaySheet";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { deadline, fit, openBills, readBill, shortName, whoPays } from "@/lib/bills";
import { actor, can, seenBills } from "@/lib/company";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import styles from "./Blocked.module.css";

export const isBlocked = (settings) => settings.conta === "bloqueada";

const KEEPS = ["As missões já publicadas continuam valendo.", "A loja recebe a equipe e confere as horas.", "Pagar faturas e baixar documentos."];
const STOPS = ["Publicar missões novas."];

const What = ({ title, icon, items }) => (
  <section className={styles.what}><h3>{title}</h3><ul>{items.map((t) => <li key={t}><Icon name={icon} size={22} />{t}</li>)}</ul></section>
);

/** O que aconteceu, o que muda e como resolver. */
function Body({ onPay, onFree }) {
  const { company, day } = useDemo();
  const [settings, , store] = useSettings();
  const money = can(settings, "dinheiro");
  // A fatura da empresa inteira é de quem cuida de todas as unidades: os outros sabem que falta pagar, sem o valor.
  const whole = !actor(settings).unidade;
  const bills = money ? openBills(seenBills(company.invoices, settings), day) : [];
  const late = bills.filter((b) => b.state === "vencida");
  // Sem nenhuma vencida (demonstração), vale a primeira em aberto.
  const due = late.length ? late : bills.slice(0, 1);
  const hidden = !due.length && (!money || !whole);
  const next = due.find((b) => !b.waiting);
  const waiting = due.length > 0 && !next;
  const sum = due.reduce((t, b) => t + b.total, 0);
  const names = whoPays(settings, hidden);
  return (
    <div className={styles.body}>
      <div className={styles.hero}>
        <div>
          <h2>{waiting ? "Esperando o banco confirmar" : due.length || hidden ? "Falta pagar para voltar a publicar" : "Nenhuma fatura em aberto"}</h2>
          {money && due.length > 0 && <p className={styles.sum} style={fit(sum)}>{brl(sum)}</p>}
          <p>{hidden ? "Há fatura vencida. A conta volta quando ela for paga." : waiting ? "O pagamento foi informado. A conta volta quando ele for confirmado." : !due.length ? "A conta já pode voltar a publicar." : due.length > 1 ? `${due.length} faturas vencidas. A conta volta quando todas forem pagas.` : `Fatura de ${due[0].name.toLowerCase()}. ${deadline(due[0])}.`}</p>
          {settings.contaMotivo && <p>{settings.contaMotivo}</p>}
        </div>
        <BrandMark state="empty" />
        {money && !hidden ? (due.length
          ? <Button onClick={() => onPay((next || due[0]).id)}>{waiting ? "Ver o pagamento" : due.length > 1 ? `Pagar a de ${shortName(next, settings.unidades)}` : "Pagar"}</Button>
          : <Button onClick={() => { store.save({ conta: "ativa", contaMotivo: "" }); notify("Conta liberada. Você já pode publicar."); onFree?.(); }}>Liberar a conta</Button>)
          : <p className={styles.ask}>{names ? `Quem pode resolver: ${names}.` : "Fale com o Responsável pela conta."}</p>}
      </div>
      <div className={styles.pair}><What title="Continua funcionando" icon="check" items={KEEPS} /><What title="Está parado" icon="block" items={STOPS} /></div>
      <p className={styles.note}>Demonstração. {late.length ? "" : "Em uma conta de verdade, o bloqueio só viria depois do vencimento. "}O prazo até bloquear ainda será definido.</p>
    </div>
  );
}

/** Folhas de pagar e do comprovante. step: { bill, paper } */
function Paying({ step, onStep }) {
  const { company, day } = useDemo();
  const [settings] = useSettings();
  const found = company.invoices.find((f) => f.id === step.bill);
  if (!found) return null;
  const bill = readBill(found, day);
  const close = () => onStep(null);
  return step.paper ? <Papers kind="recibo" bill={bill} day={day} settings={settings} onClose={close} />
    : <PaySheet bill={bill} settings={settings} onReceipt={() => onStep({ bill: bill.id, paper: true })} onClose={close} />;
}

export function BlockedPanel() {
  const [step, setStep] = useState(null);
  return <><Body onPay={(bill) => setStep({ bill })} />{step && <Paying step={step} onStep={setStep} />}</>;
}

export function BlockedBar() {
  const data = useDemo();
  const [settings] = useSettings();
  const [step, setStep] = useState(null); // { all } mostra tudo; { bill } paga
  const blocked = isBlocked(settings);
  // A folha continua aberta depois do pagamento, para a pessoa ver o comprovante.
  if (!data || (!blocked && !step)) return null;
  return (
    <>
      {blocked && (
        <button type="button" className={styles.bar} onClick={() => setStep({ all: true })}>
          <BrandMark state="empty" />
          <span><strong>Publicar está bloqueado</strong>Falta um pagamento. O que já foi publicado continua. Ver detalhes</span>
          <Icon name="next" />
        </button>
      )}
      {step?.all && <Sheet title="Conta bloqueada" onClose={() => setStep(null)}><Body onPay={(bill) => setStep({ bill })} onFree={() => setStep(null)} /></Sheet>}
      {step?.bill && <Paying step={step} onStep={setStep} />}
    </>
  );
}
