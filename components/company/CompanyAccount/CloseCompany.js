"use client";
/**
 * Encerrar a empresa inteira. Só o Responsável vê.
 *
 * nenhum     o convite para encerrar; a folha mostra o que impede ou pede a senha
 * pedido     o que ainda falta acertar, o dinheiro da saída e como desistir
 * encerrada  a despedida; fechar a folha sai da conta
 */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { useShell } from "@/components/app/AppShell/AppShell";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import look from "@/components/app/Settings/Sheets.module.css";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { dayOf } from "@/lib/bills";
import { publishStop } from "@/lib/blocked";
import { CLOSE_WORD, closingOf } from "@/lib/closing";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { BILLING } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { finishClose, giveUpClose, requestClose } from "@/services/billing";
import styles from "./CloseCompany.module.css";

const LAST_BILL = "A última fatura fecha na hora."; // só com a fatura ligada
const WHAT = ["Ninguém publica mais missões.", LAST_BILL, "O saldo e os créditos voltam para a empresa.", "O acesso de todos os gestores acaba quando não faltar nada."];

/** O que falta, com o caminho de cada um. */
const Pending = ({ items }) => (
  <ul className={styles.list}>{items.map((p) => (
    <li key={p.id}><BrandMark state="empty" /><span>{p.texto}{p.go && <Link href={p.go[0]}>{p.go[1]}</Link>}</span></li>
  ))}</ul>
);

function AskSheet({ stops, onDone, onClose }) {
  const { run, status, problem, clear } = useAction();
  const [senha, setSenha] = useState("");
  const [word, setWord] = useState("");
  const [tried, setTried] = useState(false);
  const wrong = problem?.code === "senha-incorreta";
  const okWord = word.trim().toUpperCase() === CLOSE_WORD;
  if (stops.length) return (
    <Sheet title="Encerrar empresa" onClose={onClose}>{(close) => (
      <div className={look.form}>
        <p>Antes de pedir, falta resolver:</p>
        <Pending items={stops} />
        <Button full variant="secondary" onClick={close}>Fechar</Button>
      </div>
    )}</Sheet>
  );
  return (
    <Sheet title="Encerrar empresa" onClose={onClose}>{(close) => (
      <form className={look.form} noValidate onSubmit={async (e) => {
        e.preventDefault();
        setTried(true);
        if (!senha || !okWord) return;
        let left;
        if (await run(async () => { left = await act("requestClose", requestClose, senha); })) onDone(left, close);
      }}>
        <ul className={styles.what}>{WHAT.filter((x) => BILLING || x !== LAST_BILL).map((t) => <li key={t}><Icon name="check" size={22} />{t}</li>)}</ul>
        <PasswordField label="Sua senha" name="password" autoComplete="current-password" value={senha} state={wrong || (tried && !senha) ? "error" : "idle"} error={wrong ? problem.text : "Digite a sua senha."} onChange={(e) => { setSenha(e.target.value); clear(); }} />
        <TextField label={`Para confirmar, escreva ${CLOSE_WORD}`} value={word} autoComplete="off" maxLength={20} state={tried && !okWord ? "error" : "idle"} error={`Escreva ${CLOSE_WORD}.`} onChange={(e) => setWord(e.target.value)} />
        <Problem problem={wrong ? null : problem} onRefresh={close} />
        <Button full type="submit" status={status} className={look.danger}>Pedir encerramento</Button>
        <p className={look.note}>Dá para desistir enquanto faltar algo. Missões, {BILLING && "faturas, "}razão social e CNPJ ficam guardados por lei.{!LIVE && " Demonstração: qualquer senha serve."}</p>
      </form>
    )}</Sheet>
  );
}

export default function CloseCompany({ data, settings }) {
  const { leave } = useShell();
  const { run, status, problem } = useAction();
  const [sheet, setSheet] = useState(""); // pedir | fim
  const [sure, setSure] = useState(false);
  const now = closingOf(data, settings);
  const answer = (left) => { setSure(false); if (left.situacao === "encerrada") setSheet("fim"); else { window.scrollTo({ top: 0 }); notify("Pedido feito. Veja o que ainda falta."); } };
  const drop = async () => { if (!sure) return setSure(true); if (await run(() => act("giveUpClose", giveUpClose))) { setSure(false); notify(publishStop({ ...settings, encerramentoPedidoEm: "" }) ? "Encerramento cancelado." : "Encerramento cancelado. Você já pode publicar."); } };
  const finish = () => run(async () => {
    const left = await finishClose();
    if (left.situacao === "encerrada") setSheet("fim"); else notify("O saldo foi devolvido. Ainda falta o que está na lista.");
  });
  const out = (e) => { if (!LIVE) giveUpClose().catch(() => {}); leave({ currentTarget: e?.currentTarget || document.body }); };
  return (
    <>
      {now.situacao === "nenhum" ? (
        <section className={styles.root}>
          <div><h2>Encerrar a empresa</h2><p>Para fechar a conta de todos os gestores e acertar o que falta.</p></div>
          <button type="button" className={styles.ask} onClick={() => setSheet("pedir")}>Encerrar empresa</button>
        </section>
      ) : (
        <section className={`${styles.root} ${styles.first}`}>
          <div><h2>A empresa vai ser encerrada</h2><p>Pedido em {shortDate(dayOf(now.pedidoEm))}. Ninguém publica missões até lá.</p></div>
          {now.pendencias.length > 0 ? <div className={styles.block}><h3>Ainda falta</h3><Pending items={now.pendencias} /></div> : <p className={styles.block}>Está tudo acertado. O encerramento termina em alguns minutos.</p>}
          {(now.pagar > 0 || now.devolver > 0) && <dl className={styles.money}>
            {now.pagar > 0 && <div><dt>Falta pagar</dt><dd>{brl(now.pagar)}</dd></div>}
            {now.devolver > 0 && <div><dt>Volta para a empresa</dt><dd>{brl(now.devolver)}</dd></div>}
          </dl>}
          <div className={styles.block}>
            <Problem problem={problem} />
            <div className={styles.acts}>
              <Button variant="secondary" status={status} onClick={drop}>{sure ? "Confirmar desistência" : "Desistir de encerrar"}</Button>
              {!LIVE && <button type="button" className={styles.demo} onClick={finish}>Simular a conclusão</button>}
            </div>
            {!LIVE && <p className={look.note}>Demonstração: a conclusão devolve o saldo e encerra se não faltar mais nada.</p>}
          </div>
        </section>
      )}
      {sheet === "pedir" && <AskSheet stops={now.impede} onDone={(left, close) => { if (left.situacao !== "encerrada") close(); answer(left); }} onClose={() => setSheet((s) => (s === "pedir" ? "" : s))} />}
      {sheet === "fim" && (
        <Sheet title="Empresa encerrada" onClose={() => out()}>
          <div className={styles.end} role="status">
            <BrandMark state="join" />
            <p>Obrigado por ter usado o Ponto União. O acesso de todos os gestores terminou.</p>
            {!LIVE && <p className={look.note}>Demonstração: nada foi apagado. Ao entrar de novo, a empresa de exemplo continua.</p>}
            <Button full onClick={out}>Sair</Button>
          </div>
        </Sheet>
      )}
    </>
  );
}
