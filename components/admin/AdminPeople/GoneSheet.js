"use client";
/** A ficha de quem excluiu a conta. Só resta o código e, para pedido oficial, de onde e quando a pessoa entrou. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { About, Alert, Decide, Facts, Part, Person, Soft, Timeline } from "@/components/admin/Kit";
import { LIVE } from "@/lib/api";
import useAdmin from "@/hooks/useAdmin";
import { since } from "@/lib/admin/accounts";
import { OFFICIAL } from "@/lib/admin/reasons";
import { whenText } from "@/lib/admin/registry";
import { count } from "@/lib/missions";
import { act } from "@/services/act";
import { excluidasNow, seeAccess } from "@/services/admin/acessos";
import { RealFrame } from "./RealFile";
import styles from "./People.module.css";

/** Só o dia, sem hora: lido ao meio-dia, para o fuso não puxar para a véspera. */
const day = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? since(`${d}T12:00:00`) : "breve");
function Ask({ id, onSeen, onBack }) {
  const [number, setNumber] = useState("");
  return (
    <Decide ask="Quem pediu?" reasons={OFFICIAL} other={false} ready={number.trim().length >= 3} action="Ver registros" done="Consulta registrada." onBack={onBack} onDone={() => {}}
      onRun={async ({ text }) => { const r = await act("seeAccess", seeAccess, id, `${text}, número ${number.trim()}`); onSeen(r); return r; }}
      after={["Você vê o endereço de internet (IP) e as horas de cada acesso, e os documentos que ainda estão no prazo.", "A consulta fica no Registro, com o seu nome e o motivo.", "Ninguém recebe aviso. Passe os dados só para quem fez o pedido."]}>
      <Alert title="Só para pedido oficial"><Soft>Use quando a Justiça ou uma autoridade pedir por escrito. Na dúvida, fale antes com o advogado.</Soft></Alert>
      <TextField label="Número do processo ou do ofício" autoComplete="off" value={number} maxLength={80} onChange={(e) => setNumber(e.target.value)} hint="Está no documento que você recebeu." />
    </Decide>
  );
}
export default function GoneSheet({ id, onClose }) {
  const c = useAdmin(excluidasNow).find((x) => x.id === id), [step, setStep] = useState(false), [seen, setSeen] = useState(null);
  if (!c) return null;
  return (
    <Sheet title={step ? "Registros de acesso" : "Conta excluída"} onClose={onClose}>
      <Person name={c.nome} text={`Código ${c.codigo}`} />
      {step ? <Ask id={id} onBack={() => setStep(false)} onSeen={(r) => { setSeen(r); setStep(false); }} /> : <>
        <About items={[["Os dados foram apagados", "A pessoa excluiu a conta. Nome e contatos não existem mais aqui. Documento, só se estiver no prazo de guarda."]]} />
        <Facts rows={[["Excluída em", since(c.excluidaEm)]]} />
        {seen?.documentos?.length > 0 && <Part title="Documentos guardados">{LIVE ? seen.documentos.map((d) => <div key={d.id} className={styles.kept}><div><strong>{d.nome}</strong><Soft>Será apagado em {day(d.ate)}.</Soft></div><RealFrame arquivo={d} name={d.nome} /></div>) : <Facts rows={seen.documentos.map((d) => [d.nome, `Será apagado em ${day(d.ate)}`])} />}</Part>}
        {seen ? <Part title="Registros de acesso">{seen.itens.length ? <Paged items={seen.itens} size={6} label="Páginas dos acessos">{(part) => <Timeline items={part.map((x) => ({ id: x.entrouEm, title: `IP ${x.ip}`, text: `Entrou: ${whenText(x.entrouEm)}`, when: `Último uso: ${whenText(x.ultimoAcesso)}` }))} />}</Paged> : <Soft>Não há mais nada guardado. O prazo é de {count(seen.guardaMeses, "mês", "meses")}.</Soft>}</Part>
          : <section className={styles.locked}><h3>Registros de acesso</h3><p>De onde e quando a pessoa entrou. Só para pedido oficial, com motivo. Fica registrado com o seu nome.</p><Button variant="secondary" onClick={() => setStep(true)}>Tenho um pedido oficial</Button></section>}
      </>}
    </Sheet>
  );
}
