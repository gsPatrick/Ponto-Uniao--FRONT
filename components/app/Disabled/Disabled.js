"use client";
/**
 * Disabled: a conta foi desativada. Diz o motivo e o que ainda dá para fazer:
 * receber ou pagar o que falta, levar os dados e pedir que uma pessoa reveja.
 */
import { useId, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { saveCopy } from "@/components/app/DataCenter/copy";
import Talk from "@/components/app/Support/Talk";
import { isOpen, ticketsOf } from "@/components/app/Support/tickets";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { shownBills } from "@/lib/bills";
import { can, plural } from "@/lib/company";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { earnings } from "@/lib/worker";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import { useRules } from "@/services/rules";
import styles from "./Disabled.module.css";
import { REVIEW } from "./review";
import { useConfig } from "@/services/config";

const MIN = 10;

function ReviewSheet({ onClose }) {
  const max = useConfig().limites.mensagemDoSuporte;
  const id = useId();
  const [, , store] = useSettings();
  const { run, status, problem } = useAction();
  const [text, setText] = useState("");
  const ready = text.trim().length >= MIN;
  const ask = () => mustSave(store.save({ chamados: [{ id: Date.now(), tipo: REVIEW, assunto: "Revisão da conta", texto: text.trim(), onde: "", data: today() }, ...store.get().chamados] }));
  const send = async (close) => { if (ready && await run(() => act("askReview", ask))) { notify("Pedido de revisão enviado."); close(); } };
  return (
    <Sheet title="Pedir revisão" onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <label htmlFor={id}>Por que a conta deve voltar?</label>
          <textarea id={id} rows={6} maxLength={max} value={text} onChange={(e) => setText(e.target.value)} />
          <Problem problem={problem} onRetry={() => send(close)} onRefresh={close} />
          <Button full type="submit" status={status} disabled={!ready} className={ready ? "" : styles.off}>Enviar</Button>
          <p className={styles.soft}>{ready ? (LIVE ? "" : "Demonstração: o pedido fica salvo aqui, mas ninguém recebe ainda.") : `Escreva pelo menos ${MIN} letras.`}</p>
        </form>
      )}
    </Sheet>
  );
}

/** O que a pessoa tem a receber, inclusive o que ainda espera a loja ou uma análise. */
function Receive({ data }) {
  const { ready, waiting, held, next } = earnings(data);
  const rest = [waiting > 0 && `${brl(waiting)} ainda esperam a loja confirmar.`, held > 0 && `${brl(held)} estão em análise.`].filter(Boolean);
  return (
    <section className={styles.card}>
      <h2>O que você já ganhou</h2>
      <p className={styles.sum}>{brl(ready)}</p>
      <p>{ready > 0 ? [next, ...next.later].map((p) => `${next.later.length ? `${brl(p.total)} caem` : "Cai"} no Pix de ${shortDate(p.date)}.`).join(" ") : "Nenhum valor confirmado para o próximo Pix."} {rest.join(" ")}</p>
      <div className={styles.foot}><Button full as={Link} href="/autonomo/ganhos">Ver ganhos</Button></div>
    </section>
  );
}
/** Saldo que ficou. Os gastos e o que voltou continuam à vista. */
function Left({ data, settings }) {
  const money = can(settings, "dinheiro");
  const sum = settings.unidades.reduce((t, u) => t + (data.company.wallet?.[u.id] || 0), 0);
  return (
    <section className={styles.card}>
      <h2>Saldo da empresa</h2>
      {money && <p className={styles.sum}>{brl(sum)}</p>}
      <p>{money ? "O valor continua guardado. Para receber de volta, fale com a equipe na revisão." : "Quem cuida do saldo é o Responsável ou o Financeiro da conta."}</p>
      {money && <div className={styles.foot}><Button full as={Link} href="/empresa/faturas">Ver saldo e gastos</Button></div>}
    </section>
  );
}
/** O que a empresa ainda deve. Pagar continua funcionando. */
function Owe({ data, settings }) {
  const open = shownBills(data.company.invoices, data.day).filter((f) => f.status !== "Paga");
  const sum = open.reduce((t, f) => t + f.total, 0);
  const money = can(settings, "dinheiro");
  return (
    <section className={styles.card}>
      <h2>O que falta pagar</h2>
      {money ? <p className={styles.sum}>{brl(sum)}</p> : null}
      <p>{!money ? "Quem cuida das faturas é o Responsável ou o Financeiro da conta." : open.length ? `${plural(open.length, "fatura", "faturas")} em aberto.` : "Nenhuma fatura em aberto."}</p>
      {money && <div className={styles.foot}><Button full as={Link} href="/empresa/faturas">{open.length ? "Ver e pagar" : "Ver faturas"}</Button></div>}
    </section>
  );
}

export default function Disabled({ area, onLeave }) {
  const { BILLING } = useRules().values;
  const data = useDemo();
  const [settings, , store] = useSettings();
  const { suporte } = useConfig();
  const [sheet, setSheet] = useState("");
  const company = area === "empresa";
  const owes = company && (BILLING || shownBills(data.company.invoices, data.day).some((f) => f.status !== "Paga")); // dívida antiga aparece mesmo com a fatura desligada
  const owner = !company || can(settings, "conta");
  const copying = useAction();
  const copy = async () => { if (await copying.run(() => act("copyData", saveCopy, area, store))) notify("Cópia baixada."); };
  const reviews = ticketsOf(settings).filter((c) => c.tipo === REVIEW);
  const review = reviews.find(isOpen);
  const past = !review && reviews[0]; // encerrada sem a conta voltar: dá para pedir outra
  const answered = review?.stage === "respondido";
  return (
    <div className={styles.root}>
      <section className={styles.hero}>
        <div>
          <h1>{company ? "A conta da empresa está desativada" : "Sua conta está desativada"}</h1>
          <p className={styles.why}><strong>Motivo</strong>{settings.contaMotivo || "O motivo não foi informado. Peça a revisão para saber mais."}</p>
          <p>{company ? "Publicar missões e receber novas pessoas fica desligado." : "Reservar missões e fazer check-in fica desligado."}</p>
        </div>
        <BrandMark state="empty" />
      </section>
      <div className={styles.cards}>
        {!company ? <Receive data={data} /> : <>{owes && <Owe data={data} settings={settings} />}{!BILLING && <Left data={data} settings={settings} />}</>}
        <section className={styles.card}>
          <h2>{answered ? "A equipe respondeu" : review ? "Revisão pedida" : past ? "Revisão encerrada" : "Não concorda?"}</h2>
          <p>{answered ? "Leia a resposta. Se ainda não concorda, continue na mesma conversa." : review ? `${suporte.situacoes[review.stage]}. A conversa fica guardada.` : past && owner ? "Se surgiu algo novo, você pode pedir outra." : owner ? "Conte o que aconteceu e peça que uma pessoa da equipe reveja a decisão." : "Só o Responsável pela conta pode pedir a revisão."}</p>
          {owner && <div className={styles.foot}>{review ? <Button full variant="secondary" onClick={() => setSheet(review.key)}>Abrir conversa</Button> : <Button full variant="secondary" onClick={() => setSheet(REVIEW)}>{past ? "Pedir outra revisão" : "Pedir revisão"}</Button>}
            {past && <button type="button" className={styles.link} onClick={() => setSheet(past.key)}>Ver a última conversa</button>}</div>}
        </section>
        <section className={styles.card}>
          <h2>{company ? "Os dados da empresa" : "Seus dados"}</h2>
          <p>{owner ? "Continuam guardados. Você pode levar uma cópia agora." : "Quem baixa a cópia é o Responsável pela conta."}</p>
          {owner && <div className={styles.foot}><Problem problem={copying.problem} onRetry={copy} /><Button full variant="quiet" status={copying.status} onClick={copy}>Baixar dados</Button>
            <Link className={styles.link} href={`/${area}/documentos`}>Ver documentos</Link></div>}
        </section>
      </div>
      <div className={styles.demo}>
        {!LIVE && <p>Demonstração: esta conta foi desativada em Simular.</p>}
        <div><button type="button" onClick={onLeave}>Sair da conta</button>{!LIVE && <Button variant="secondary" onClick={() => { store.save({ conta: "ativa", contaMotivo: "" }); notify("Conta reativada."); }}>Reativar a conta</Button>}</div>
      </div>
      {sheet === REVIEW && <ReviewSheet onClose={() => setSheet("")} />}
      {sheet && sheet !== REVIEW && <Talk ticket={sheet} onClose={() => setSheet("")} />}
    </div>
  );
}
