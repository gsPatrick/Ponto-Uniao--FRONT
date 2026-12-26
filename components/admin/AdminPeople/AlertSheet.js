"use client";
/** Uma conta em verificação: por que parou, o arquivo ao lado do anterior e a resposta. Limpar solta; confirmar mantém parada. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Alert, Decide, Facts, Flags, Foot, Part, Person, Soft } from "@/components/admin/Kit";
import { ago, waitOf } from "@/lib/admin/queues";
import { CLEAR, CONFIRM } from "@/lib/admin/reasons";
import { CHECKING_SAYS } from "@/lib/blocked";
import { act } from "@/services/act";
import { bookingsOf, cancelBookings, dayOf, decideAlert, oldComesBack, othersOf, seeSignup } from "@/services/admin/cadastros";
import { contaOf } from "@/services/admin/contas";
import { jobName } from "@/services/admin/demoContas";
import Bookings, { cancelSays, missions } from "./Bookings";
import { Locked, Reads } from "./Files";
import Marks from "./Marks";
import { PaperView } from "./PaperSheet";
import styles from "./People.module.css";

const STATE = { aberto: "Esperando a sua resposta", confirmado: "Suspeita confirmada", limpo: "Liberada" };
function Clear({ a, onBack, onDone }) {
  const [take, setTake] = useState("sim"), [jobs, setJobs] = useState(a.funcoes), card = a.origem === "carteira", yes = take === "sim", shop = a.area === "empresa", others = othersOf(a), c = shop && contaOf(a.empresa);
  const open = others ? `A conta continua parada: ainda ${others === 1 ? "há outra verificação aberta" : `há outras ${others} verificações abertas`}.` : shop ? (c.situacao === "ativa" ? "A empresa volta a publicar na hora e recebe o aviso." : "A verificação termina, mas a empresa continua sem publicar, por outro motivo.") : "A pessoa volta a reservar na hora e recebe o aviso.";
  return (
    <Decide reasons={CLEAR} ask="Como você conferiu?" action="Liberar" done="Conta liberada da verificação." ready={!yes || !card || jobs.length > 0} onBack={onBack} onDone={onDone} onRun={({ text }) => act("decideAlert", decideAlert, a.id, { decisao: "limpar", nota: text, aceitar: yes, funcoes: jobs })}
      after={[open, yes ? "O documento enviado passa a valer." : oldComesBack(a) ? "O documento de antes volta a valer." : "Nenhum documento vale por enquanto. A pessoa pode enviar outro.", "Missão que você já cancelou não volta."]}>
      <div className={styles.group}><h3>O documento vale?</h3><Segmented label="O documento vale?" options={[{ id: "sim", name: "Sim, aceitar" }, { id: "nao", name: "Não" }]} value={take} onChange={setTake} /></div>
      {yes && card && <Marks title="Quais funções ele comprova?" options={a.funcoes.map((id) => [id, jobName(id)])} value={jobs} onChange={setJobs} />}
    </Decide>
  );
}
function Cancel({ a, list, onBack, onDone }) {
  const [picked, setPicked] = useState([]);
  return <Decide action={picked.length ? `Cancelar ${missions(picked.length)}` : "Cancelar missões"} done="Missões canceladas." ready={picked.length > 0} onBack={onBack} onDone={onDone} onRun={() => act("cancelBookings", cancelBookings, a.conta, picked)} after={picked.length ? [...cancelSays(picked.length), "A pessoa recebe um aviso de que a missão foi cancelada, sem o motivo.", "Não dá para desfazer."] : ["Escolha as missões acima."]}><Bookings list={list} picked={picked} onPick={setPicked} /></Decide>;
}
export default function AlertSheet({ item: a, onClose }) {
  const [rows, setRows] = useState(null), [step, setStep] = useState(""), shop = a.area === "empresa", list = bookingsOf(a.conta), back = () => setStep("");
  const steps = (close) => (step === "liberar" ? <Clear a={a} onBack={back} onDone={close} /> : step === "cancelar" ? <Cancel a={a} list={list} onBack={back} onDone={back} /> : (
    <Decide key="sim" reasons={CONFIRM} action="Confirmar suspeita" done="Suspeita confirmada." onBack={back} onDone={close} onRun={({ text }) => act("decideAlert", decideAlert, a.id, { decisao: "confirmar", nota: text })}
      after={[a.trava ? (shop ? "A empresa continua sem publicar." : "A pessoa continua sem reservar.") : "O documento continua sem valer. A conta segue funcionando.", "Ninguém recebe aviso, e o motivo fica só com a equipe.", "A conta não é desativada. Se quiser, desative pela ficha dela.", "Dá para liberar depois, em Decididas."]} />
  ));
  return (
    <Sheet title={{ liberar: "Liberar a conta", confirmar: "Confirmar suspeita", cancelar: "Cancelar missões" }[step] || "Conta em verificação"} wide={!!rows && step !== "cancelar"} onClose={onClose}>{(close) => (
      <>
        <Person name={a.nome} foto={a.foto} text={shop ? "Empresa" : "Autônomo"} />
        <Flags items={[STATE[a.situacao], a.situacao === "aberto" ? waitOf(a).text : a.decididoEm && dayOf(a.decididoEm)].filter(Boolean)} />
        {!step && <Alert title={a.nota}><p>{a.docNome}. Marcado {ago(a.abertoEm)}.{a.decisaoNota && ` Resposta da equipe: ${a.decisaoNota.replace(/^./, (c) => c.toLowerCase())}.`}</p></Alert>}
        {step === "cancelar" ? steps(close) : !rows ? <>
          {a.situacao !== "limpo" && <><Part title="Enquanto isso"><Soft>{!a.trava ? "A conta funciona normalmente. Só este documento não vale." : shop ? "A empresa não publica. O que já foi publicado continua, e quem trabalhou recebe." : "A pessoa não reserva. O saldo, o extrato e o Pix continuam."}</Soft></Part>
            <Reads items={[[shop ? "A empresa" : "A pessoa", !a.trava ? "Documento não aceito. Fale com o suporte para saber o que fazer." : shop ? CHECKING_SAYS : "Sua conta está em verificação. Por enquanto não dá para reservar. Se precisar, fale com o suporte."]]} /></>}
          {!shop && list.futuras.length > 0 && a.situacao !== "limpo" && <Part title={`${missions(list.futuras.length)} ${list.futuras.length === 1 ? "marcada" : "marcadas"}`}><Soft>Continuam de pé até você cancelar.</Soft><div className={styles.links}><Button variant="secondary" onClick={() => setStep("cancelar")}>Escolher o que cancelar</Button></div></Part>}
          <Locked title="O documento e os dados" text={a.situacao === "limpo" ? "Estão guardados aqui." : "Confira de novo antes de responder."} action="Abrir documento" onSee={() => seeSignup(a.id)} onData={setRows} />
        </> : (
          <div className={styles.sides}><PaperView paper={a} /><div className={styles.side}>{step ? steps(close) : <>
            <Part title="Dados do cadastro"><Facts rows={rows} /></Part>
            {a.situacao !== "limpo" && <Foot><Button full onClick={() => setStep("liberar")}>Está tudo certo, liberar</Button>{a.situacao === "aberto" && <Button full variant="secondary" onClick={() => setStep("confirmar")}>Confirmar suspeita</Button>}</Foot>}
          </>}</div></div>
        )}
      </>
    )}</Sheet>
  );
}
