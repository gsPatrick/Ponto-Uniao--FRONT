"use client";
/** A ficha de uma conta: o que a pessoa ou a empresa é, tem e já fez, e o que a equipe pode fazer. Cada decisão abre no lugar da ficha. */
import { useMemo, useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { About, Facts, Flags, Person } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import { statesOf } from "@/lib/admin/accounts";
import { ago } from "@/lib/admin/queues";
import { blockBack, fichaOf, seeAccount } from "@/services/admin/contas";
import { adminNow } from "@/services/admin/store";
import { STEPS } from "./AccountSteps";
import { COMPANY, Leaving } from "./CompanyFile";
import { Locked } from "./Files";
import { PERSON } from "./PersonFile";
import styles from "./People.module.css";

/** Por que a conta está parada, e o que continua valendo. */
function why(f) {
  const shop = f.area === "empresa", open = f.alertas.find((a) => a.situacao !== "limpo" && a.trava), kept = f.situacao === "desativada" && shop && blockBack(f);
  return [
    f.situacao === "desativada" && [`Desativada: ${f.motivo.toLowerCase()}`, shop ? "Não publica nem põe saldo. Ainda entra, vê o que tem e fala com o suporte." : "Não reserva nem antecipa. Ainda entra, vê o extrato e recebe o que falta."],
    kept && ["Volta bloqueada", `Antes de parar, estava bloqueada: ${kept.motivo.toLowerCase()}.`],
    f.situacao === "bloqueada" && [`Bloqueada: ${f.motivo.toLowerCase()}`, `Não publica missão nova. As que já existem continuam.${f.origem === "divida" ? " Pagando a fatura, volta sozinha." : ""}`],
    open && ["Em verificação", shop ? "Não publica até você decidir sobre o documento." : "Não reserva até você decidir sobre o documento. O saldo e o Pix continuam."],
    f.suspensao && ["Suspensa por falta", "Volta a reservar sozinha quando o prazo terminar."],
    !shop && f.saidaPedidaEm && [`Pediu para excluir a conta ${ago(f.saidaPedidaEm)}`, "A exclusão termina sozinha quando não faltar missão, Pix nem resposta da equipe."],
    f.situacao === "encerrada" && ["Empresa encerrada", "Não volta. O histórico fica guardado aqui."],
  ].filter(Boolean);
}
export default function AccountSheet({ id, onClose }) {
  const now = useAdmin(adminNow), f = useMemo(() => fichaOf(id), [id, now]), shop = f.area === "empresa", topics = shop ? COMPANY : PERSON; // eslint-disable-line react-hooks/exhaustive-deps
  const [tab, setTab] = useState("resumo"), [step, setStep] = useState(null), [rows, setRows] = useState(null), go = (name, data) => setStep({ name, data }), back = () => setStep(null);
  const Step = step && STEPS[step.name], Topic = topics.find(([x]) => x === tab)[2], alert = f.alertas.find((a) => a.situacao === "aberto"), over = f.situacao === "encerrada", off = f.situacao === "desativada";
  return (
    <Sheet title={Step ? Step.title(f) : shop ? "Ficha da empresa" : "Ficha do autônomo"} wide={!Step} onClose={onClose}>{(close) => (
      <>
        <Person name={f.nome} foto={f.foto} text={[shop ? "Empresa" : "Autônomo", f.cidade].filter(Boolean).join(", ")} />
        {Step ? <Step.Form f={f} data={step.data} onBack={back} onDone={back} /> : <>
          <Flags items={statesOf(f)} />
          <About items={why(f)} />
          {shop && f.saidaPedidaEm && !over && <Leaving f={f} go={go} />}
          <div className={styles.file}>
            <div className={styles.panel}>
              <Chips label="Assuntos da ficha" options={topics.map(([x, name]) => [x, name])} value={tab} onChange={setTab} />
              <div key={tab} className={styles.tab}><Topic f={f} go={go} close={close} /></div>
            </div>
            <div className={styles.aside}>
              {!over && <section className={styles.do}><h3>O que você pode fazer</h3>
                {alert && <Link href={`/admin/verificacao?abrir=${alert.id}`}>Decidir a verificação</Link>}
                {off ? <Button full variant={alert ? "secondary" : "primary"} onClick={() => go("voltar")}>Reativar conta</Button> : <>
                  {shop && f.situacao === "bloqueada" && <Button full variant={alert ? "secondary" : "primary"} onClick={() => go("liberar")}>Liberar empresa</Button>}
                  <Button full variant="secondary" onClick={() => go("pedir")}>Pedir documento</Button>
                  {shop && !(f.situacao === "bloqueada" && f.origem === "equipe") && <Button full variant="secondary" onClick={() => go("bloquear")}>Bloquear empresa</Button>}
                  <Button full variant="secondary" onClick={() => go("parar")}>Desativar conta</Button>
                </>}
                {!shop && <Button full variant="secondary" onClick={() => go("camiseta")}>{f.camisetaEm ? "Desmarcar camiseta" : "Marcar camiseta recebida"}</Button>}
                {!shop && <Button full variant="secondary" onClick={() => go("segurar")}>Segurar um ganho</Button>}
                {f.podeTrocarChave && <Button full variant="secondary" onClick={() => go("chave")}>Trocar chave Pix</Button>}
              </section>}
              {rows ? <section className={styles.do}><h3>Dados completos</h3><Facts rows={rows} /></section> : <Locked title="Dados completos" text={shop ? "CNPJ, razão social e contatos." : "CPF, contatos e chave Pix."} action="Ver dados" onSee={() => seeAccount(id)} onData={setRows} />}
            </div>
          </div>
        </>}
      </>
    )}</Sheet>
  );
}
