"use client";
/** Pedir um documento a uma pessoa, a uma empresa ou a todas de uma vez. Só botões: o documento, o motivo e o prazo. */
import { useState } from "react";
import Chips from "@/components/molecules/Chips/Chips";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Choice, Decide } from "@/components/admin/Kit";
import { ASK_DOC } from "@/lib/admin/reasons";
import { docsNow } from "@/lib/docs";
import { addDays, dayShort, today } from "@/lib/missions";
import { act } from "@/services/act";
import { askPaper } from "@/services/admin/cadastros";
import { totalOf } from "@/services/admin/contas";
import styles from "./People.module.css";

const TERMS = [["3", "3 dias"], ["7", "7 dias"], ["15", "15 dias"], ["30", "30 dias"]];
/** Só os passos: para usar dentro de uma folha já aberta. conta: { id, nome, area }, ou nada para pedir a todos. */
export function AskPaperForm({ conta, onBack, onDone }) {
  const [area, setArea] = useState(conta?.area || "autonomo"), [doc, setDoc] = useState(""), [dias, setDias] = useState("7"), many = !conta, docs = docsNow(area).map((d) => [d.name, d.name]), until = dayShort(addDays(today(), Number(dias))).toLowerCase();
  const who = conta ? conta.nome : `${totalOf(area).toLocaleString("pt-BR")} ${area === "empresa" ? "empresas" : "autônomos"}`;
  return (
    <Decide action={many ? "Pedir a todos" : "Pedir documento"} done="Pedido enviado." ready={!!doc} reasons={ASK_DOC} onBack={onBack} onDone={onDone}
      onRun={({ text }) => act("askPaper", askPaper, { area, quem: conta?.id, nome: conta?.nome, documento: doc, motivo: text, dias: Number(dias) })}
      after={[`${who} ${conta || totalOf(area) === 1 ? "recebe" : "recebem"} um aviso para enviar até ${until}.`, "Quem está com este documento em análise não recebe o pedido.", "Passar do prazo não bloqueia a conta sozinho. O que chegar aparece em Documentos."]}>
      {many && <Segmented label="Para quem" options={[{ id: "autonomo", name: "Autônomos" }, { id: "empresa", name: "Empresas" }]} value={area} onChange={(a) => { setArea(a); setDoc(""); }} />}
      <div className={styles.group}><h3>Qual documento?</h3><Chips label="Qual documento?" options={docs} value={doc} onChange={setDoc} /></div>
      <div className={styles.group}><h3>Até quando?</h3><Choice label="Até quando?" options={TERMS} value={dias} onChange={setDias} /></div>
    </Decide>
  );
}
export default function AskPaper({ onClose }) { return <Sheet title="Pedir a todos" onClose={onClose}>{(close) => <AskPaperForm onBack={close} onDone={close} />}</Sheet>; }
