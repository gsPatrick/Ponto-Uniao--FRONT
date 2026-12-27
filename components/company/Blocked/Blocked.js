"use client";
/**
 * Empresa bloqueada (settings.conta === "bloqueada"): por dívida ou pela equipe (settings.contaOrigem). Quem decide o texto é lib/blocked.js.
 *
 * BlockedBar     a única faixa no alto das telas quando a empresa não pode publicar, por qualquer motivo de publishStop
 * BlockedPanel   a conta bloqueada, no lugar de Publicar
 * StopPanel      encerrando, em verificação ou sem procuração, no lugar de Publicar
 * Pagar a fatura devolve a conta a "ativa" (PaySheet) só no bloqueio por dívida. O prazo até bloquear é decisão do cliente.
 */
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Papers from "@/components/company/CompanyBills/Papers";
import PaySheet from "@/components/company/CompanyBills/PaySheet";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { deadline, fit, openBills, readBill, shortName, whoConfirms, whoPays } from "@/lib/bills";
import { askText } from "@/components/company/NoAccess/NoAccess";
import { FREE, blockedWhy, isBlocked, publishStop } from "@/lib/blocked";
import { actor, can, seenBills } from "@/lib/company";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import styles from "./Blocked.module.css";

const KEEPS = ["As missões já publicadas continuam valendo.", "A loja recebe a equipe e confere as horas."];
const DEBT_KEEPS = [...KEEPS, "Pagar faturas e baixar documentos."];
const TEAM_KEEPS = [...KEEPS, "Ver o saldo e baixar documentos."];
const STOPS = ["Publicar missões novas."];
const STOPPED = { encerrando: [...STOPS, "Adicionar saldo."], verificacao: [...STOPS, "Aumentar lugares."], procuracao: [...STOPS, "Aumentar lugares."] };

const What = ({ title, icon, items }) => (
  <section className={styles.what}><h3>{title}</h3><ul>{items.map((t) => <li key={t}><Icon name={icon} size={22} />{t}</li>)}</ul></section>
);

/** A equipe bloqueou: o motivo e o suporte. A fatura vencida, se houver, vem à parte: pagar não libera. */
function ByTeam({ why, onFree, onPay }) {
  const { company, day } = useDemo();
  const [settings, , store] = useSettings();
  const late = why.late && can(settings, "dinheiro") ? openBills(seenBills(company.invoices, settings), day).filter((b) => b.state === "vencida") : [];
  const free = () => { store.save(FREE); notify("Conta liberada. Você já pode publicar."); onFree?.(); };
  return (
    <div className={styles.body}>
      <div className={styles.hero}>
        <div><h2>A nossa equipe bloqueou a conta</h2><p>{why.text}</p></div>
        <BrandMark state="empty" />
        <Button as={Link} href={why.go[0]}>{why.go[1]}</Button>
      </div>
      <div className={styles.pair}><What title="Continua funcionando" icon="check" items={late.length ? DEBT_KEEPS : TEAM_KEEPS} /><What title="Está parado" icon="block" items={STOPS} /></div>
      {late.length > 0 && (
        <section className={styles.what}>
          <h3>{late.length > 1 ? `${late.length} faturas vencidas` : "Fatura vencida"}</h3>
          <p className={styles.sum} style={fit(late.reduce((t, b) => t + b.total, 0))}>{brl(late.reduce((t, b) => t + b.total, 0))}</p>
          <p className={styles.apart}>Pagar não libera a conta, mas a fatura continua em aberto.</p>
          <Button variant="secondary" onClick={() => onPay((late.find((b) => !b.waiting) || late[0]).id)}>{late.every((b) => b.waiting) ? "Ver o pagamento" : "Ver e pagar"}</Button>
        </section>
      )}
      {!LIVE && <p className={styles.note}>Demonstração. <button type="button" onClick={free}>Liberar a conta</button></p>}
    </div>
  );
}
function Body(props) {
  const { company, day } = useDemo();
  const [settings] = useSettings();
  const why = blockedWhy(company.invoices, settings, day);
  return why.debt ? <ByDebt {...props} /> : <ByTeam why={why} {...props} />;
}

/** Há fatura vencida: o que aconteceu, o que muda e como resolver. */
function ByDebt({ onPay }) {
  const { company, day } = useDemo();
  const [settings] = useSettings();
  const money = can(settings, "dinheiro");
  // A fatura da empresa inteira é de quem cuida de todas as unidades: os outros sabem que falta pagar, sem o valor.
  const whole = !actor(settings).unidade;
  const bills = money ? openBills(seenBills(company.invoices, settings), day) : [];
  const due = bills.filter((b) => b.state === "vencida");
  const hidden = !due.length;
  const next = due.find((b) => !b.waiting);
  const waiting = due.length > 0 && !next;
  const sum = due.reduce((t, b) => t + b.total, 0);
  const names = whoPays(settings, hidden && !(money && whole));
  return (
    <div className={styles.body}>
      <div className={styles.hero}>
        <div>
          <h2>{waiting ? `Esperando ${whoConfirms(due[0])} confirmar` : "Falta pagar para voltar a publicar"}</h2>
          {money && due.length > 0 && <p className={styles.sum} style={fit(sum)}>{brl(sum)}</p>}
          <p>{hidden ? "Há fatura vencida. A conta volta quando ela for paga." : waiting ? "O pagamento foi informado. A conta volta quando ele for confirmado." : due.length > 1 ? `${due.length} faturas vencidas. A conta volta quando todas forem pagas.` : `Fatura de ${due[0].name.toLowerCase()}. ${deadline(due[0])}.`}</p>
        </div>
        <BrandMark state="empty" />
        {!hidden
          ? <Button onClick={() => onPay((next || due[0]).id)}>{waiting ? "Ver o pagamento" : due.length > 1 ? `Pagar a de ${shortName(next, settings.unidades)}` : "Pagar"}</Button>
          : <p className={styles.ask}>{names ? `Quem pode resolver: ${names}.` : "Fale com o Responsável pela conta."}</p>}
      </div>
      <div className={styles.pair}><What title="Continua funcionando" icon="check" items={DEBT_KEEPS} /><What title="Está parado" icon="block" items={STOPS} /></div>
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

const CLOSING_KEEPS = [...KEEPS, "Ver o que falta acertar em Conta."];
/** Só o encerramento depende de outra pessoa da empresa: os outros textos já dizem o que esperar ou a quem pedir. */
const askOf = (stop, settings) => (stop.id === "encerrando" && !stop.go ? askText(settings, "conta").replace("Peça", "Para desistir, peça") : "");
/** Encerrando, em verificação ou sem procuração: o conteúdo de Publicar enquanto está parado. */
export const StopPanel = ({ stop, settings }) => (
  <div className={styles.body}>
    <div className={styles.hero}>
      <div><h2>{stop.title}</h2><p>{stop.text}</p>{askOf(stop, settings) && <p className={styles.ask}>{askOf(stop, settings)}</p>}</div>
      <BrandMark state={stop.id === "verificacao" ? "loading" : "empty"} />
      <Button as={Link} href={stop.go ? stop.go[0] : "/empresa/missoes"}>{stop.go ? stop.go[1] : "Ver missões"}</Button>
    </div>
    <div className={styles.pair}><What title="Continua funcionando" icon="check" items={stop.id === "encerrando" ? CLOSING_KEEPS : TEAM_KEEPS} /><What title="Está parado" icon="block" items={STOPPED[stop.id] || STOPS} /></div>
  </div>
);
export function BlockedPanel() {
  const [step, setStep] = useState(null);
  return <><Body onPay={(bill) => setStep({ bill })} />{step && <Paying step={step} onStep={setStep} />}</>;
}

export function BlockedBar() {
  const data = useDemo();
  const [settings] = useSettings();
  const [step, setStep] = useState(null); // { all } mostra tudo; { bill } paga
  const blocked = isBlocked(settings);
  const said = usePathname() === "/empresa/nova" && can(settings, "publicar"); // ali o cartão já diz tudo
  const stop = publishStop(settings);
  // Um aviso só. O do bloqueio abre a folha dele; os outros levam ao próximo passo ou dizem a quem pedir.
  if (data && stop && !["bloqueada", "desativada"].includes(stop.id) && !step) {
    const Tag = stop.go ? Link : "p";
    return !said && (
      <Tag className={styles.bar} {...(stop.go && { href: stop.go[0] })}>
        <BrandMark state={stop.id === "verificacao" ? "loading" : "empty"} />
        <span><strong>{stop.title}</strong>{stop.text} {stop.go ? stop.go[1] : askOf(stop, settings)}</span>
        {stop.go && <Icon name="next" />}
      </Tag>
    );
  }
  // A folha continua aberta depois do pagamento, para a pessoa ver o comprovante.
  if (!data || ((!blocked || said) && !step)) return null;
  return (
    <>
      {blocked && (
        <button type="button" className={styles.bar} onClick={() => setStep({ all: true })}>
          <BrandMark state="empty" />
          <span><strong>Publicar está bloqueado</strong>{blockedWhy(data.company.invoices, settings, data.day).debt ? "Falta um pagamento." : "Fale com o suporte."} O que já foi publicado continua. Ver detalhes</span>
          <Icon name="next" />
        </button>
      )}
      {step?.all && <Sheet title="Conta bloqueada" onClose={() => setStep(null)}><Body onPay={(bill) => setStep({ bill })} onFree={() => setStep(null)} /></Sheet>}
      {step?.bill && <Paying step={step} onStep={setStep} />}
    </>
  );
}
