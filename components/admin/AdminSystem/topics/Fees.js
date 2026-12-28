"use client";
/** Taxas e pagamentos: a taxa da empresa, a recarga, para onde a empresa paga e a fatura. */
import { useEffect, useRef } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import TextField from "@/components/molecules/TextField/TextField";
import { SaveBar, Setting } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft from "@/hooks/useRuleDraft";
import { PAY_FIELDS } from "@/lib/admin/payTo";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const HINT = { chave: "CPF, CNPJ, e-mail, celular ou chave aleatória.", titular: "Como aparece no banco. A empresa confere antes de pagar.", banco: "Ajuda a empresa a conferir.", instrucao: "Uma frase curta. Pode ficar vazio." };
export const Locked = ({ name, text, value }) => <Setting name={name} text={text}><span className={kit.locked}><Icon name="lock" size={20} />{value}</span></Setting>;

function PayTo({ draft }) {
  const now = draft.value("PAY_TO"), put = (k, v) => draft.set("PAY_TO", { ...now, [k]: v });
  const me = useRef(null);
  // Quem vem do aviso "Falta a sua chave Pix" cai direto aqui.
  useEffect(() => { if (window.location.hash === "#chave") me.current?.scrollIntoView({ block: "center" }); }, []);
  return (
    <div ref={me} className={styles.fields} role="group" aria-label="Para onde a empresa paga">
      <p className={styles.say}>{now.chave ? "A empresa vê estes dados ao pedir uma recarga. Trocar pede a sua senha." : "Sem a chave Pix, a empresa pede a recarga, mas não sabe para onde pagar. Quando você salvar, os pedidos que já esperam também passam a ver."}</p>
      {PAY_FIELDS.map(([k, name]) => <TextField key={k} label={name} hint={HINT[k]} value={now[k] ?? ""} maxLength={k === "instrucao" ? 200 : 120} autoComplete="off" onChange={(e) => put(k, e.target.value)} />)}
    </div>
  );
}
export default function Fees() {
  const draft = useRuleDraft("taxas");
  return (
    <div className={kit.topic}>
      <RuleCards topic="taxas" draft={draft} own={{
        FEE_FROM: <Locked name="Quem paga a taxa" value="A empresa" text="Descontar de quem trabalha só pode ser ligado depois da resposta do advogado." />,
        PAY_TO: <PayTo draft={draft} />,
      }} />
      <SaveBar {...draft.bar} />
    </div>
  );
}
