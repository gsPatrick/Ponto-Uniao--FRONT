"use client";
/** Donos: quem pode mexer no pagamento automático e escolher outros donos. Pede a senha, e o último não sai. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Card, Decide } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { act } from "@/services/act";
import { iOwn, isMe, lastOwner, setOwner, useOwners } from "@/services/admin/owners";
import styles from "./System.module.css";

/** No lugar do que só dono abre. */
export const OnlyOwner = () => <Card title="Só um dono abre esta parte" text="Ela mexe com dinheiro. Peça a um dono para mudar, ou para colocar você como dono." />;
export default function Owners() {
  const list = useOwners(), [open, setOpen] = useState(null), c = open; // a conta como estava ao abrir: depois de salvar, a folha não vira a ação contrária enquanto fecha
  if (!iOwn(list)) return <div className={kit.topic}><OnlyOwner /></div>;
  const giving = c && !c.dono, me = c && isMe(c);
  return (
    <div className={kit.topic}>
      <Card title="Donos do painel" text="Um dono pode ligar o pagamento automático, trocar os dados da Efí e escolher outros donos. As outras pessoas da equipe fazem todo o resto.">
        <ul className={`${styles.rows} ${styles.after}`} aria-label="Equipe">{list.map((x) => {
          const off = x.situacao !== "ativa", last = x.dono && lastOwner(list, x.id);
          return <li key={x.id} className={styles.follow}><span><strong>{x.email}{isMe(x) && " (você)"}</strong><small>{off ? "Conta desativada" : x.dono ? (last ? "Dono. É o único: escolha outro antes de tirar" : "Dono") : "Equipe"}</small></span>
            {!off && !last && <button type="button" className={styles.link} aria-label={`${x.dono ? "Tirar de dono" : "Tornar dono"}: ${x.email}`} onClick={() => setOpen(x)}>{x.dono ? "Tirar de dono" : "Tornar dono"}</button>}</li>;
        })}</ul>
      </Card>
      {c && <Sheet title={giving ? "Tornar dono" : "Tirar de dono"} onClose={() => setOpen(null)}>{(close) => (
        <Decide password action={giving ? "Tornar dono" : "Tirar de dono"} done={giving ? "Agora é dono." : "Não é mais dono."} onBack={close} onDone={close}
          after={giving ? ["Esta pessoa poderá ligar o pagamento automático e trocar os dados da Efí.", "Ela também poderá escolher e tirar donos, inclusive você.", "Todos os donos recebem um e-mail."]
            : [me ? "Você deixa de abrir o pagamento automático e esta lista." : "Esta pessoa deixa de mexer no pagamento automático.", me ? "Só outro dono pode colocar você de volta." : "O resto do painel continua igual para ela.", "Todos os donos recebem um e-mail."]}
          onRun={({ senha }) => act("setOwner", setOwner, { id: c.id, dono: giving, senha })}><p className={styles.say}><strong>{c.email}</strong></p></Decide>
      )}</Sheet>}
    </div>
  );
}
