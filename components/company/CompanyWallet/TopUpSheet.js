"use client";
/** Adicionar saldo a uma unidade: primeiro quanto, depois o pagamento. made: o id de uma recarga já pedida. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Problem from "@/components/app/Problem/Problem";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import { topUpIdeas, unitName } from "@/lib/bills";
import { brl } from "@/lib/themes";
import { topUpRule } from "@/lib/topup";
import { act } from "@/services/act";
import { chargeTopUp } from "@/services/billing";
import { useRules } from "@/services/rules";
import TopUpStatus from "./TopUpStatus";
import styles from "./CompanyWallet.module.css";

const whole = (n) => `R$ ${n.toLocaleString("pt-BR")}`;
/** Só números inteiros: "1500" → "1.500". */
const mask = (v) => { const n = Number(v.replace(/\D/g, "").slice(0, 9)); return n ? n.toLocaleString("pt-BR") : ""; };

export default function TopUpSheet({ unit, made, units, company, settings, onClose }) {
  const [id, setId] = useState(made);
  const item = (company.recargas || []).find((r) => r.id === id);
  const [to, setTo] = useState(item?.unit || unit);
  const { min, max } = topUpRule(useRules().values);
  const ideas = topUpIdeas({ min, max });
  const [typed, setTyped] = useState((item?.valor || ideas[0]).toLocaleString("pt-BR"));
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const value = Number(typed.replace(/\D/g, ""));
  const ok = value >= min && value <= max;
  const name = unitName(units);
  const ask = async (e) => {
    e.preventDefault();
    setTried(true);
    if (ok) await run(async () => setId((await act("chargeTopUp", chargeTopUp, to, value)).id));
  };
  const again = () => { setTo(units.some((u) => u.id === item.unit) ? item.unit : units[0].id); setTyped(item.valor.toLocaleString("pt-BR")); setId(null); };
  return (
    <Sheet title={item ? "Recarga" : "Adicionar saldo"} onClose={onClose}>{(close) => (item ? <TopUpStatus item={item} place={unitName(settings.unidades)(item.unit)} settings={settings} onAgain={again} onClose={close} /> : (
      <form className={styles.form} noValidate onSubmit={ask}>
        {units.length > 1 && <div className={styles.field}><h3>Para qual unidade?</h3><div className={bills.from}><Select label="Unidade" options={units.map((u) => [u.id, u.nome])} value={to} onChange={setTo} /></div></div>}
        <p>{name(to)} tem {brl(company.wallet?.[to] || 0)} agora.</p>
        <div className={styles.field}><h3>Quanto?</h3><Chips label="Valores prontos" options={ideas.map((n) => [n, whole(n)])} value={value} onChange={(n) => setTyped(n.toLocaleString("pt-BR"))} /></div>
        <TextField label="Outro valor, em reais" inputMode="numeric" autoComplete="off" value={typed} onChange={(e) => setTyped(mask(e.target.value))} state={tried && !ok ? "error" : "idle"}
          hint={`De ${whole(min)} a ${whole(max)}.`} error={value > max ? `O máximo é ${whole(max)}.` : `O mínimo é ${whole(min)}.`} />
        <Problem problem={problem} onRefresh={close} />
        <Button full type="submit" status={status}>Pedir recarga</Button>
      </form>
    ))}</Sheet>
  );
}
