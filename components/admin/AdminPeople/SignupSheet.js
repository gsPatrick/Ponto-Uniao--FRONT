"use client";
/** Um cadastro por dentro: os documentos ao lado do que a pessoa escreveu, e a decisão no mesmo lugar. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { About, Decide, Facts, Flags, Foot, Part, Person } from "@/components/admin/Kit";
import { SENT, quote } from "@/lib/admin/reasons";
import { reasonsNow } from "@/services/admin/conteudos";
import { inLine, waitOf } from "@/lib/admin/queues";
import { act } from "@/services/act";
import { approveSignup, dayOf, denySignup, fixSignup, seeSignup } from "@/services/admin/cadastros";
import { jobName } from "@/services/admin/demoContas";
import { Locked, Reads, Viewer } from "./Files";
import Marks from "./Marks";
import styles from "./People.module.css";

const DONE = { aprovado: "Aprovado", recusado: "Não aprovado", corrigir: "Esperando a correção" };
const WHY = [...SENT.map(([id, name]) => [id, name]), ["dados", "Não bate com os dados"]];
function Fix({ item, onBack, onDone }) {
  const [fixes, setFixes] = useState({}), ids = Object.keys(fixes), toggle = (list) => setFixes(Object.fromEntries(list.map((id) => [id, fixes[id] || ""]))), names = Object.fromEntries(item.docs);
  return (
    <Decide action="Pedir correção" done="Pedido enviado." ready={ids.length > 0 && ids.every((id) => fixes[id])} onRun={() => act("fixSignup", fixSignup, item.id, fixes)} onBack={onBack} onDone={onDone}
      after={["A pessoa recebe um aviso e um e-mail dizendo o que falta.", "Ela envia só isso de novo. O resto continua salvo.", "O cadastro volta para esta lista quando ela enviar."]}>
      <Marks title="O que precisa vir de novo?" options={item.docs} value={ids} onChange={toggle} />
      {ids.map((id) => <div key={id} className={styles.fix}><h3>{names[id]}: o que houve?</h3><Chips label={`Motivo: ${names[id]}`} options={WHY.map(([, name]) => [name, name])} value={fixes[id]} onChange={(why) => setFixes({ ...fixes, [id]: why })} /></div>)}
    </Decide>
  );
}
export default function SignupSheet({ item, onClose }) {
  const [rows, setRows] = useState(null), [step, setStep] = useState(""), shop = item.area === "empresa", who = shop ? "A empresa" : "A pessoa", back = () => setStep("");
  const title = { aprovar: "Aprovar cadastro", corrigir: "Pedir correção", recusar: "Não aprovar" }[step] || (shop ? "Cadastro de empresa" : "Cadastro");
  const decide = (close) => (step === "corrigir" ? <Fix item={item} onBack={back} onDone={close} /> : step === "recusar" ? (
    <Decide key="nao" reasons={reasonsNow("motivosDaEquipe.cadastro").map(([id, name]) => [id, name, [`${who} lê: ${quote(name)}.`, "Ela pode corrigir os dados ou pedir que outra pessoa da equipe confira.", "Ela não entra enquanto isso."]])} after={[`${who} recebe um aviso e um e-mail com o motivo que você escolher.`, "Ela pode corrigir os dados ou pedir que outra pessoa da equipe confira.", "Ela não entra enquanto isso."]} action="Não aprovar" done="Cadastro não aprovado."
      onRun={({ text }) => act("denySignup", denySignup, item.id, text)} onBack={back} onDone={close} />
  ) : (
    <Decide key="sim" action="Aprovar" done="Cadastro aprovado." onRun={() => act("approveSignup", approveSignup, item.id)} onBack={back} onDone={close}
      after={[`${who} recebe um aviso e um e-mail na hora.`, shop ? "Ela já pode colocar saldo e publicar missões." : "Ela já pode reservar missões.", `Passa a aparecer em ${shop ? "Empresas" : "Autônomos"}. Se precisar, dá para desativar a conta por lá.`]} />
  ));
  return (
    <Sheet title={title} wide={!!rows} onClose={onClose}>{(close) => (
      <>
        <Person name={item.nome} foto={item.foto} text={inLine(shop ? "Empresa" : "Autônomo", item.cidade)} />
        <Flags items={[item.feito ? `${DONE[item.feito]}${item.decididoEm ? `, ${dayOf(item.decididoEm).toLowerCase()}` : ""}` : waitOf(item).text, item.revisao && "Pediu revisão", item.procurador && "Quem abriu é procurador"].filter(Boolean)} />
        {item.revisao && !item.feito && <About items={[["Pediu para conferir de novo", item.motivo.trim() ? `Da outra vez, o motivo foi: ${item.motivo.toLowerCase()}.` : "Da outra vez, ninguém anotou o motivo."]]} />}
        {item.feito && item.motivo && item.feito !== "aprovado" && <Reads items={[[who, item.motivo]]} />}
        {!rows ? <>
          <Part title="O que enviou"><Facts rows={[["Cidade", item.cidade], ["Documentos", item.docs.map(([, n]) => n).join(", ")], [!shop && "Funções", item.funcoes.map(jobName).join(", ")]].filter(([k]) => k)} /></Part>
          <Locked title="Dados e documentos" text={item.feito ? "Estão guardados aqui." : "Confira os dois lados antes de decidir."} action="Abrir documentos" onSee={() => seeSignup(item.id)} onData={setRows} />
        </> : (
          <div className={styles.sides}>
            <Viewer docs={item.docs} nome={item.nome} rows={rows} files={rows.arquivos} item={item} />
            <div className={styles.side}>
              {step ? decide(close) : <>
                <Part title="O que a pessoa escreveu"><Facts rows={rows} /></Part>
                {!item.feito && <Foot><Button full onClick={() => setStep("aprovar")}>Aprovar</Button><Button full variant="secondary" onClick={() => setStep("corrigir")}>Pedir correção</Button><Button full variant="secondary" onClick={() => setStep("recusar")}>Não aprovar</Button></Foot>}
              </>}
            </div>
          </div>
        )}
      </>
    )}</Sheet>
  );
}
