"use client";
/** Taxas e pagamentos: a taxa da empresa, a recarga, para onde a empresa paga e a fatura. */
import { useEffect, useRef } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import TextField from "@/components/molecules/TextField/TextField";
import { SaveBar, Setting } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft from "@/hooks/useRuleDraft";
import { useContent } from "@/services/admin/conteudos";
import PixFields from "./PixFields";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

export const Locked = ({ name, text, value }) => <Setting name={name} text={text}><span className={kit.locked}><Icon name="lock" size={20} />{value}</span></Setting>;

function PayTo({ draft }) {
  const now = draft.value("PAY_TO"), put = (v) => draft.set("PAY_TO", { ...now, ...v }), firm = useContent().value("empresa");
  const me = useRef(null);
  // Quem vem do aviso "Falta a sua chave Pix" cai direto aqui.
  useEffect(() => { if (window.location.hash === "#chave") me.current?.scrollIntoView({ block: "center" }); }, []);
  return (
    <div ref={me} className={styles.fields} role="group" aria-label="Para onde a empresa paga">
      <p className={styles.say}>{now.chave ? "A empresa vê estes dados ao pedir uma recarga. Trocar pede a sua senha." : "Sem a chave Pix, a empresa pede a recarga, mas não sabe para onde pagar. Quando você salvar, os pedidos que já esperam também passam a ver."}</p>
      <PixFields value={now} firm={firm} onChange={put} />
      <TextField label="Recado para a empresa" hint="Uma frase curta. Pode ficar vazio." value={now.instrucao ?? ""} maxLength={200} autoComplete="off" onChange={(e) => put({ instrucao: e.target.value })} />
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
