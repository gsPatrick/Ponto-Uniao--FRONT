"use client";
/** TalkSheet: quem escreveu, a conversa e a resposta. O texto fica guardado até ser enviado. */
import { useId, useState } from "react";
import { About, Alert, Decide, Facts, Foot, Person } from "@/components/admin/Kit";
import { detail } from "@/components/admin/Kit/Detail";
import AttachField, { pasteInto } from "@/components/app/Support/AttachField";
import Conversation from "@/components/app/Support/Conversation";
import useAttachments from "@/components/app/Support/useAttachments";
import Problem from "@/components/app/Problem/Problem";
import Button from "@/components/atoms/Button/Button";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import useSavedText from "@/hooks/useSavedText";
import { addReady, fromText, messagesOf, readyFor, tabOf, typeOf } from "@/lib/admin/requests";
import { plural } from "@/lib/company";
import { dayName, shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { closeRequest, decideReview, replyRequest } from "@/services/admin/atendimento";
import { useConfig } from "@/services/config";
import styles from "./AdminSupport.module.css";

const REVIEW = [{ id: "sim", name: "Reativar" }, { id: "nao", name: "Manter como está" }];
const YES = [["engano", "Foi um engano nosso"], ["resolvido", "O que faltava foi resolvido"], ["explicou", "A explicação resolve o caso"]];
const NO = [["mesmo", "O motivo de antes continua valendo"], ["falta", "Ainda falta um documento"], ["regras", "As regras de uso não foram seguidas"]];
function Review({ request: p, onBack, close }) {
  const [way, setWay] = useState("sim"), yes = way === "sim";
  return (
    <Decide key={way} ask="Por quê?" reasons={yes ? YES : NO} action={yes ? "Reativar a conta" : "Manter como está"} done={yes ? "Conta reativada." : "Resposta enviada."} onBack={onBack} onDone={close} onRun={({ text }) => act("decideReview", decideReview, p.id, yes, text)}
      after={yes ? [`${p.nome.split(" ")[0]} recebe o aviso e já pode entrar.`, "Se havia um bloqueio antes, ele continua valendo.", "O motivo aparece na conversa, e o pedido encerra."] : [`${p.nome.split(" ")[0]} recebe o aviso e lê o motivo na conversa.`, "A conta não muda, e o pedido encerra.", "A pessoa pode pedir de novo."]}>
      <Segmented label="O que fazer com a conta" options={REVIEW} value={way} onChange={setWay} />
    </Decide>
  );
}
function Reply({ request: p, onClosing, onReview }) {
  const id = useId(), { limites } = useConfig(), [text, setText, clear] = useSavedText(p.id), files = useAttachments(), { run, status, problem } = useAction();
  const ready = readyFor(p, limites.prazoDosDados), can = (text.trim() || files.ready.length) && !files.waiting && !files.failed;
  const send = async () => { if (!can || !(await run(() => act("replyRequest", replyRequest, p.id, text, files.ready)))) return; clear(); files.sent(); notify("Resposta enviada."); };
  return (
    <form className={styles.write} onSubmit={(e) => { e.preventDefault(); send(); }}>
      {ready.length > 0 && <div className={styles.ready}><h3>Respostas prontas</h3><div className={detail.flags}>{ready.map(([name, t]) => <button key={name} type="button" className={styles.pick} onClick={() => setText(addReady(text, t, ready).slice(0, limites.mensagemDoSuporte))}>{name}</button>)}</div></div>}
      <label htmlFor={id}>Sua resposta</label>
      <textarea id={id} rows={4} maxLength={limites.mensagemDoSuporte} value={text} onChange={(e) => setText(e.target.value)} onPaste={pasteInto(files)} />
      <AttachField files={files} disabled={status !== "idle"} />
      <Problem problem={problem} onRetry={send}>{problem && text && <p className={styles.saved}>O seu texto continua aqui.</p>}</Problem>
      <Foot>
        <Button full type="submit" status={status} disabled={!can} className={can ? "" : detail.off}>Enviar resposta</Button>
        <p>{p.nome.split(" ")[0]} recebe um aviso e lê a resposta na conversa. Mensagem enviada não dá para apagar.</p>
        {onReview && <Button full variant="secondary" onClick={onReview}>Decidir sobre a conta</Button>}
        <Button full variant="secondary" onClick={onClosing}>Encerrar pedido</Button>
      </Foot>
    </form>
  );
}
export default function TalkSheet({ request: p, onClose }) {
  const [step, setStep] = useState(""), type = typeOf(p.tipoDaCaixa), over = p.situacao === "encerrado", first = p.nome.split(" ")[0], back = () => setStep("");
  const { limites } = useConfig(), phone = p.de.celular;
  return (
    <Sheet title={step === "encerrar" ? "Encerrar pedido" : step === "conta" ? "Decidir sobre a conta" : p.assunto} onClose={onClose}>{(close) => (
      <>
        <Person name={p.nome} foto={p.foto} text={fromText(p)} />
        {step === "encerrar" ? (
          <Decide action="Encerrar pedido" done="Pedido encerrado." onBack={back} onDone={close} onRun={() => act("closeRequest", closeRequest, p.id)} after={[`${first} recebe o aviso de que o pedido foi encerrado.`, "A conversa continua guardada para os dois.", `Se precisar, ${first} pode reabrir. Você não consegue reabrir por aqui.`]}>
            {p.situacao !== "respondido" && <Alert title="Este pedido ainda não teve resposta"><p>Escreva uma resposta antes de encerrar, para {first} saber o que foi feito.</p></Alert>}
          </Decide>
        ) : step === "conta" ? <Review request={p} onBack={back} close={close} /> : (
          <>
            {p.tipoDaCaixa === "acidente" && tabOf(p) === "esperando" && <Alert title="Primeiro, a pessoa"><p>Pergunte como {first} está agora e se já teve atendimento. Se for grave, ligue.</p>{phone && <a className={styles.call} href={`tel:${phone.replace(/\D/g, "")}`}>Ligar para {phone}</a>}</Alert>}
            {p.tipoDaCaixa === "dados" && tabOf(p) === "esperando" && <Alert title={`Responda até ${shortDate(p.prazo)}`}><p>{first} tem direito a uma resposta completa em {plural(limites.prazoDosDados, "dia", "dias")}, contados do envio.</p></Alert>}
            {p.situacaoDaConta && !over && <About items={[[p.situacaoDaConta === "inativada" ? "Conta sem uso" : "Conta desativada", "Leia o pedido e decida se a conta volta a funcionar."]]} />}
            <Conversation visible me="suporte" names={{ voce: p.nome, suporte: "Ponto União" }} messages={messagesOf(p)} />
            {over ? <About items={[["Pedido encerrado", `A conversa fica guardada. Se ${first} reabrir, o pedido volta para Esperando.`]]} /> : <Reply request={p} onClosing={() => setStep("encerrar")} onReview={p.tipoDaCaixa === "conta" ? () => setStep("conta") : undefined} />}
            <Facts rows={[["Tipo", type.one], ["Chegou", `${dayName(p.data.slice(0, 10))}, ${p.data.slice(11, 16)}`], ["Loja", p.onde], ["Aconteceu", p.quando && `${dayName(p.quando.slice(0, 10))}, ${p.quando.slice(11, 16)}`], ["Função", p.role], ["Celular", phone], ["E-mail", p.de.email]]} />
          </>
        )}
      </>
    )}</Sheet>
  );
}
