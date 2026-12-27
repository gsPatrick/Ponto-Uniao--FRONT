"use client";
/** PostSheet: o que a pessoa publicou, por que está aqui e as saídas. A pessoa nunca sabe que houve denúncia nem de quem. */
import { dot } from "@/lib/admin/queues";
import { useState } from "react";
import { About, Alert, Decide, Foot, Person } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { reportsOf, whatOf, whyHere } from "@/lib/admin/community";
import { act } from "@/services/act";
import { decidePost, isOut } from "@/services/admin/comunidade";
import { useConfig } from "@/services/config";
import styles from "./AdminCommunity.module.css";

const TITLE = { publicar: "Deixar no ar", retirar: "Tirar do ar", limitar: "Tirar e limitar o perfil", parar: "Limitar o perfil", liberar: "Liberar o perfil" };
const DONE = { publicar: "Está no ar.", retirar: "Saiu do ar.", limitar: "Saiu do ar, e o perfil foi limitado.", parar: "Perfil limitado.", liberar: "Perfil liberado." };
export default function PostSheet({ post: x, onClose }) {
  const [step, setStep] = useState(""), { motivos } = useConfig().comunidade, first = x.nome.split(" ")[0], profile = x.tipo === "perfil", out = isOut(x), waits = x.situacao === "analise", reported = x.denuncias.length > 0, what = whatOf(x).toLowerCase(), it = what === "publicação" ? "A" : "O";
  const quiet = reported && `${first} não fica sabendo que houve denúncia.`, read = `${first} recebe um aviso e lê o motivo${reported ? ", sem saber de denúncia" : ""}.`, limit = [`${first} só pode ler a Comunidade, e o que publicou some enquanto durar.`, `As missões e os ganhos de ${first} não mudam.`, "Você pode liberar quando quiser."];
  const after = {
    publicar: [out ? `${it} ${what} volta para o ar, e ${first} recebe um aviso.` : waits ? `${it} ${what} aparece para todos, e ${first} recebe um aviso.` : `${it} ${what} continua no ar.`, reported && "As denúncias são encerradas.", quiet, "Se alguém denunciar de novo, volta para você decidir."],
    retirar: [waits || out ? `${it} ${what} não aparece na Comunidade.` : `${it} ${what} some da Comunidade na hora.`, read, `${first} pode pedir para rever, e você pode devolver.`],
    limitar: [`${it} ${what} sai da Comunidade.`, read, ...limit], parar: [read, ...limit],
    liberar: [out ? `${first} volta a publicar e recebe um aviso.` : "O perfil continua como está.", reported && "As denúncias são encerradas.", quiet, "Você pode limitar depois, se precisar."],
  }[step];
  const name = { ...TITLE, ...(waits && { publicar: "Publicar", retirar: "Não publicar" }), ...(out && { publicar: "Devolver ao ar", retirar: "Manter fora do ar" }), ...(!out && { liberar: "Manter o perfil" }) };
  const go = (id, variant) => <Button key={id} full variant={variant} onClick={() => setStep(id)}>{name[id]}</Button>;
  const ways = profile ? (out ? ["liberar"] : ["liberar", "parar"]) : out ? ["publicar", ...(x.contestacao ? ["retirar"] : [])] : ["publicar", "retirar", "limitar"];
  return (
    <Sheet title={name[step] || whatOf(x)} onClose={onClose}>{(close) => (
      <>
        <Person name={x.nome} foto={x.rosto} text={reported && !out ? "Está no ar agora" : whyHere(x)} />
        {(x.texto || x.foto) && <blockquote className={styles.quote}>{x.texto}{x.foto && <img src={x.foto} alt="Foto da publicação" />}</blockquote>}
        {step ? <Decide key={step} reasons={["retirar", "limitar", "parar"].includes(step) ? motivos.filter(([id]) => id !== "outro") : []} action={name[step]} done={waits && step === "publicar" ? "Publicado." : DONE[step]} after={after} onBack={() => setStep("")} onDone={close} onRun={({ text }) => act("decidePost", decidePost, x.id, step, text)} /> : (
          <>
            {reported && <Alert title={whyHere(x)}><ul className={styles.why}>{reportsOf(x, motivos).map(([motive, n, texts]) => <li key={motive}><strong>{motive}</strong><b>{n}</b>{texts[0] && <span>“{texts[0]}”</span>}</li>)}</ul></Alert>}
            {x.contestacao && <Alert title={`${first} pediu para rever`}><p>“{x.contestacao.texto}”</p></Alert>}
            {out && x.motivo && <About items={[["Motivo que a pessoa leu", dot(x.motivo)]]} />}
            <Foot>{ways.map((id, i) => go(id, i ? "secondary" : undefined))}</Foot>
          </>
        )}
      </>
    )}</Sheet>
  );
}
