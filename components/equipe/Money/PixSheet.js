"use client";
/** Um Pix: valor, chave para copiar, de onde vem o dinheiro e o que aconteceu no banco. Ver a chave inteira fica registrado. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import { Row, Rows } from "@/components/app/Page/Page";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Applied from "@/components/equipe/Kit/Applied";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Note } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { asMoney, KEY_TYPE, maskKey, PIX, when } from "@/lib/equipe/say";
import { jobName } from "@/lib/equipe/samples";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { payPix, resendPix, returnPix, showKey, teamAct } from "@/services/equipe/actions";
import styles from "./PixSheet.module.css";

const WAYS = [{ id: "feito", name: "Fiz o Pix", text: "O valor já saiu da sua conta." }, { id: "voltou", name: "O Pix voltou", text: "O banco devolveu ou não aceitou a chave." }];
const copy = async (text, said) => { try { await navigator.clipboard.writeText(text); notify(said); } catch { notify("Não deu para copiar. Selecione o texto e copie."); } };

export default function PixSheet({ v, id, queue, onNext, onClose }) {
  const live = v.repasses.find((x) => x.id === id);
  const [kept] = useState(live); // pago pela outra área, o Pix muda de lista
  const r = live || kept, p = v.pessoa(r.pessoa);
  const [key, setKey] = useState(false);
  const [done, setDone] = useState("");
  const { run, status, problem, clear } = useAction();
  const see = async () => { if (await run(() => teamAct("showKey", showKey, r, p))) setKey(true); };
  const next = queue.find((x) => x.id !== id && x.situacao === "enviando");
  const waiting = r.situacao === "enviando", soon = v.antes.find((a) => a.id === id)?.prazo;
  const text = { feito: `${p.nome} já vê ${brl(r.total)} como pago.`, voltou: `${p.nome} recebe um aviso para conferir a chave Pix.`, fila: `O Pix de ${p.nome} espera por você de novo.` }[done];
  return (
    <Sheet title={done ? "Pix" : p.nome} onClose={onClose}>
      {(close) => done ? <Done title={{ feito: "Pix feito", voltou: "Devolução registrada", fila: "De volta na fila" }[done]} text={text} onClose={close}>{next && <Button full variant="secondary" onClick={() => onNext(next)}>Próximo Pix</Button>}</Done> : (
        <>
          <section className={styles.pay}>
            <div><p>Valor</p><strong>{brl(r.total)}</strong>{waiting && <button type="button" onClick={() => copy(asMoney(r.total), "Valor copiado.")}>Copiar</button>}</div>
            <div><p>{p.pix ? `Chave Pix (${KEY_TYPE[p.pix.tipo]})` : "Chave Pix"}</p><strong className={styles.key}>{key ? p.pix?.chave : maskKey(p.pix)}</strong>{waiting && p.pix && (key ? <button type="button" onClick={() => copy(p.pix.chave, "Chave copiada.")}>Copiar</button> : <button type="button" aria-busy={status === "loading"} onClick={see}>Mostrar</button>)}</div>
          </section>
          <Problem problem={problem} onRetry={see} onRefresh={clear} />
          {waiting && (p.pix ? <Note>Ver a chave inteira fica no registro do painel, com a hora.</Note> : <Note>Esta pessoa ainda não cadastrou a chave. O Pix espera por ela.</Note>)}
          <Facts items={[["Situação", waiting ? "" : PIX[r.situacao][1]], ["Pago em", when(r.pagoEm)], ["Motivo", r.motivo], ["Prazo", soon?.text], ["Pedido em", r.tipo === "antecipado" ? when(r.pedidoEm) : ""], ["Valor das missões", r.taxa ? brl(r.total + r.taxa) : ""], ["Taxa de antecipação", r.taxa ? brl(r.taxa) : ""]]} />
          <div><h3 className={styles.sub}>Missões neste Pix</h3><Rows>{r.itens.map((i, n) => <Row key={n} title={jobName(i.role)} text={`${i.place}, ${shortDate(i.date)}`}>{brl(i.pay)}</Row>)}</Rows></div>
          {waiting && p.pix && <Decide key="pagar" name="payPix" options={WAYS} label="O que o banco disse" hint="A pessoa vai ler. Exemplo: o banco não encontrou esta chave." need={(w) => w === "voltou"} button={(w) => (w === "voltou" ? "Registrar a devolução" : "Marcar como feito")}
            effect={(w) => <Effect lines={w === "voltou" ? [["Pix", "Falta pagar", "Devolvido"], ["Valor da pessoa", `${brl(r.total)}, continua guardado`]] : [["Pix", "Falta pagar", "Feito"], [`${p.nome.split(" ")[0]} vê`, `${brl(r.total)} pagos hoje`]]} />} run={(w, why) => (w === "voltou" ? returnPix(r, p, why) : payPix(r, p))} onDone={setDone} />}
          {r.situacao === "falhou" && <Decide key="fila" name="resendPix" options={[{ id: "fila" }]} need={() => false} effect={() => <Effect lines={[["Pix", "Devolvido", "Falta pagar"], ["Chave que vale", maskKey(p.pix)]]} />} button="Pôr na fila de novo" run={() => resendPix(r, p)} onDone={setDone} />}
          <Applied version={r.versao} ids={r.tipo === "antecipado" ? ["ADVANCE_FEE", "ADVANCE_DAYS", "ADVANCE_UNTIL"] : ["PAYOUT_DAY"]} />
        </>
      )}
    </Sheet>
  );
}
