"use client";
/** Um documento ou uma carteira de trabalho por dentro: o novo ao lado do que valia, e a decisão. */
import { useMemo, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { About, Decide, Facts, Flags, Foot, Part, Person } from "@/components/admin/Kit";
import { waitOf } from "@/lib/admin/queues";
import { NEUTRAL, SENT, quote } from "@/lib/admin/reasons";
import { contentNow, reasonsNow } from "@/services/admin/conteudos";
import { act } from "@/services/act";
import { approvePaper, dayOf, oldComesBack, privateOf, refusePaper, seeSignup } from "@/services/admin/cadastros";
import { jobName } from "@/services/admin/demoContas";
import { Locked, Pair, Reads, Viewer } from "./Files";
import Marks from "./Marks";
import Suspect from "./Suspect";
import styles from "./People.module.css";

/** O arquivo, sozinho ou ao lado do anterior. Demonstração: a troca muda a data de emissão. */
export function PaperView({ paper }) {
  const rows = useMemo(() => privateOf(paper).filter(([k]) => /CPF|CNPJ|Nome completo|Raz|assina|Nasc/.test(k)), [paper]), docs = useMemo(() => [[paper.doc, paper.name || paper.docNome]], [paper]);
  const old = useMemo(() => rows.concat([["Emissão", "00/00/2024"]]), [rows]), now = useMemo(() => rows.concat([["Emissão", "00/00/2026"]]), [rows]);
  const files = { [paper.doc]: paper.arquivo }; // só com a API
  return paper.anterior ? <Pair files={files} item={paper} doc={paper.doc} name={paper.name || paper.docNome} nome={paper.nome} rows={now} old={old} before={dayOf(paper.anterior.em).toLowerCase()} /> : <Viewer files={files} item={paper} docs={docs} nome={paper.nome} rows={now} />;
}
export default function PaperSheet({ item, onClose }) {
  const [rows, setRows] = useState(null), [step, setStep] = useState(""), card = item.tipo === "carteira", [jobs, setJobs] = useState(card ? item.funcoes : []), shop = item.area === "empresa", who = shop ? "A empresa" : "A pessoa", back = () => setStep(""), returns = oldComesBack(item);
  const kept = item.anterior ? returns ? "O documento de antes volta a valer enquanto isso." : "O documento de antes não volta a valer: procuração precisa de um envio novo." : "Até lá, o que depende dele fica parado.";
  const decide = (close) => (step === "suspeita" ? <Suspect paper={item} onBack={back} onDone={close} /> : step === "outro" ? (
    <Decide key="outro" other={false} ask="O que houve com o arquivo?" action="Pedir outro" done="Pedido enviado." onBack={back} onDone={close} onRun={({ id, text }) => act("refusePaper", refusePaper, item.id, id, text)}
      reasons={reasonsNow("recusas", "envio").map(([id, name, read]) => [id, name, [`${who} lê: ${quote(read)}`, kept, "O novo envio volta para esta lista."]])} after={[`${who} recebe um aviso com o motivo que você escolher.`, kept, "O novo envio volta para esta lista."]} />
  ) : (
    <Decide key="sim" action={card ? "Aceitar carteira" : "Aprovar"} done={card ? "Carteira aceita." : "Documento aprovado."} ready={!card || jobs.length > 0} onBack={back} onDone={close} onRun={() => act("approvePaper", approvePaper, item.id, card ? jobs : undefined)}
      after={[`${who} recebe um aviso na hora.`, card ? (jobs.length ? `Libera missões de ${jobs.map(jobName).join(" e ")}, sem precisar de curso.` : "Escolha pelo menos uma função.") : "O documento passa a valer agora.", item.anterior && "O de antes deixa de valer.", "Se precisar, dá para pedir outro depois, na ficha da conta."]}>
      {card && <Marks title="Quais funções ela comprova?" options={item.funcoes.map((id) => [id, jobName(id)])} value={jobs} onChange={setJobs} />}
    </Decide>
  ));
  const result = item.feito && (item.feito === "aprovado" ? "Aprovado" : item.suspeita ? "Em verificação" : "Pedimos outro");
  return (
    <Sheet title={{ suspeita: "Abrir verificação", outro: "Pedir outro", sim: card ? "Aceitar carteira" : "Aprovar documento" }[step] || item.name} wide={!!rows} onClose={onClose}>{(close) => (
      <>
        <Person name={item.nome} foto={item.foto} text={shop ? `Empresa. Enviado por ${item.quem}` : "Autônomo"} />
        <Flags items={[result ? `${result}${item.decididoEm ? `, ${dayOf(item.decididoEm).toLowerCase()}` : ""}` : waitOf(item).text, item.anterior && "É uma troca"].filter(Boolean)} />
        {item.feito === "recusado" && <Reads items={[[who, item.suspeita ? NEUTRAL : contentNow("recusas").find((r) => r.name === item.motivo)?.text ?? SENT.find(([, n]) => n === item.motivo)?.[2]]]} />}
        {!rows ? <>
          {item.anterior && !item.feito && <About items={[["Já existe um aprovado", `Vale desde ${dayOf(item.anterior.em).toLowerCase()}. Os dois aparecem lado a lado.`]]} />}
          {card && <Part title="Funções que quer comprovar"><Facts rows={item.funcoes.map((id) => [jobName(id), item.feito === "aprovado" ? (item.aceitas.length && !item.aceitas.includes(id) ? "Não aceita" : "Aceita") : "Para conferir"])} /></Part>}
          <Locked title="O arquivo e os dados" text="Confira o nome, os números e as datas." action="Abrir documento" onSee={() => seeSignup(item.id)} onData={setRows} />
        </> : (
          <div className={styles.sides}>
            <PaperView paper={item} />
            <div className={styles.side}>{step ? decide(close) : <>
              <Part title="Dados do cadastro"><Facts rows={rows} /></Part>
              {!item.feito && <Foot><Button full onClick={() => setStep("sim")}>{card ? "Aceitar" : "Aprovar"}</Button><Button full variant="secondary" onClick={() => setStep("outro")}>Pedir outro</Button><Button full variant="secondary" onClick={() => setStep("suspeita")}>Desconfio deste documento</Button></Foot>}
            </>}</div>
          </div>
        )}
      </>
    )}</Sheet>
  );
}
