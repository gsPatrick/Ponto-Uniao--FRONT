"use client";
/** Quem entra no painel: dar e tirar acesso, e quem é dono. Pede a senha, e o último dono não sai. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Card, Decide } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { isEmail } from "@/lib/validate";
import { act } from "@/services/act";
import { addAccess, iOwn, isMe, lastOwner, setAccess, setOwner, useOwners } from "@/services/admin/owners";
import styles from "./System.module.css";

/** No lugar do que só dono abre. */
export const OnlyOwner = () => <Card title="Só um dono abre esta parte" text="Ela mexe com dinheiro e com quem entra no painel. Peça a um dono para mudar, ou para colocar você como dono." />;
const MAIL = "Todos os donos recebem um e-mail.";
/** O que cada botão faz. `me`: a pessoa está mudando a si mesma. */
const STEPS = {
  dar: { title: "Tornar dono", done: "Agora é dono.", run: (id, senha) => act("setOwner", setOwner, { id, dono: true, senha }), after: () => ["Esta pessoa poderá ligar o pagamento automático e trocar os dados da Efí.", "Ela também poderá dar acesso ao painel e escolher ou tirar donos, inclusive você.", MAIL] },
  tirar: { title: "Tirar de dono", done: "Não é mais dono.", run: (id, senha) => act("setOwner", setOwner, { id, dono: false, senha }), after: (me) => [me ? "Você deixa de abrir o pagamento automático e esta lista." : "Esta pessoa deixa de mexer no pagamento automático.", me ? "Só outro dono pode colocar você de volta." : "O resto do painel continua igual para ela.", MAIL] },
  parar: { title: "Desativar acesso", done: "Acesso desativado.", run: (id, senha) => act("setAccess", setAccess, { id, ativo: false, senha }), after: () => ["Esta pessoa sai do painel na hora, em todos os aparelhos.", "O que ela já fez continua no Registro.", "Dá para reativar quando quiser.", MAIL] },
  voltar: { title: "Reativar acesso", done: "Acesso reativado.", run: (id, senha) => act("setAccess", setAccess, { id, ativo: true, senha }), after: () => ["Esta pessoa volta a entrar com a mesma senha e o código do e-mail.", MAIL] },
};
function Invite({ onBack, onDone }) {
  const [email, setEmail] = useState(""), ok = isEmail(email);
  return (
    <Decide password action="Dar acesso" done="Acesso criado. A pessoa recebeu um e-mail." ready={ok} onBack={onBack} onDone={onDone} onRun={({ senha }) => act("addAccess", addAccess, { email, senha })}
      after={["A pessoa recebe um e-mail e cria a própria senha.", "Toda vez que entrar, ela digita um código que chega no e-mail.", "Ela faz tudo no painel, menos o que é só de dono.", MAIL]}>
      <TextField label="E-mail da pessoa" type="email" inputMode="email" autoComplete="off" maxLength={80} value={email} state={email && !ok ? "error" : "idle"} error="Confira o e-mail." onChange={(e) => setEmail(e.target.value)} />
    </Decide>
  );
}
export default function Owners() {
  const list = useOwners(), [open, setOpen] = useState(null); // [passo, conta como estava ao abrir]: depois de salvar, a folha não vira a ação contrária enquanto fecha
  if (!iOwn(list)) return <div className={kit.topic}><OnlyOwner /></div>;
  const [step, c] = open ?? [], s = STEPS[step], link = (id, name, x) => <button type="button" className={styles.link} aria-label={`${name}: ${x.email}`} onClick={() => setOpen([id, x])}>{name}</button>;
  return (
    <div className={kit.topic}>
      <Card title="Quem entra no painel" text="Um dono pode ligar o pagamento automático, trocar os dados da Efí e escolher quem entra aqui. As outras pessoas da equipe fazem todo o resto.">
        <ul className={`${styles.rows} ${styles.after}`} aria-label="Equipe">{list.map((x) => {
          const off = x.situacao !== "ativa", last = x.dono && lastOwner(list, x.id);
          return <li key={x.id} className={styles.follow}><span><strong>{x.email}{isMe(x) && " (você)"}</strong><small>{off ? "Acesso desativado" : x.dono ? (last ? "Dono. É o único: escolha outro antes de tirar" : "Dono") : "Equipe"}</small></span>
            <div className={styles.acts}>{off ? link("voltar", "Reativar", x) : x.dono ? !last && link("tirar", "Tirar de dono", x) : <>{link("dar", "Tornar dono", x)}{!isMe(x) && link("parar", "Desativar", x)}</>}</div></li>;
        })}</ul>
        <div className={styles.after}><Button variant="secondary" onClick={() => setOpen(["convidar"])}><Icon name="plus" />Dar acesso a alguém</Button></div>
      </Card>
      {step === "convidar" && <Sheet title="Dar acesso ao painel" onClose={() => setOpen(null)}>{(close) => <Invite onBack={close} onDone={close} />}</Sheet>}
      {s && <Sheet title={s.title} onClose={() => setOpen(null)}>{(close) => <Decide password action={s.title} done={s.done} onBack={close} onDone={close} after={s.after(isMe(c))} onRun={({ senha }) => s.run(c.id, senha)}><p className={styles.say}><strong>{c.email}</strong></p></Decide>}</Sheet>}
    </div>
  );
}
