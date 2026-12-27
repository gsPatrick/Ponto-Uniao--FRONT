"use client";
/** Uma turma por dentro: quando, onde, quem se inscreveu, a chamada depois que começa, mudar e cancelar. */
import { useState } from "react";
import { About, Decide, Facts, Flags, Foot, Names, Part, Soft, Total } from "@/components/admin/Kit";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Button from "@/components/atoms/Button/Button";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { begun, canEdit, classWhen, freesText, leftOf, markName, over, stages, unmarked } from "@/lib/admin/classes";
import { plural } from "@/lib/company";
import { sentence, spanText } from "@/lib/missions";
import { act } from "@/services/act";
import { cancelClass } from "@/services/admin/cursos";
import Roll from "./Roll";

const WHY = [["instrutor", "O instrutor não pode ir neste dia"], ["lugar", "O lugar não está disponível"], ["poucos", "Poucas pessoas se inscreveram"]];
export default function ClassSheet({ t, onEdit, onClose }) {
  const [step, setStep] = useState(""), n = t.people.length, on = begun(t), back = () => setStep(""), counts = stages(t), left = leftOf(t);
  const state = t.canceled ? "Cancelada" : over(t) ? "Terminou" : on ? "Acontecendo agora" : left ? `${plural(left, "lugar livre", "lugares livres")} de ${t.seats}` : "Lotada";
  return (
    <Sheet title={step === "chamada" ? "Quem veio?" : step ? "Cancelar turma" : "Turma"} onClose={onClose}>{(close) => step === "chamada" ? <Roll t={t} onBack={back} onDone={back} /> : step ? (
      <Decide ask="Por quê? Quem se inscreveu vai ler." reasons={WHY} action="Cancelar a turma" done="Turma cancelada." onRun={({ text }) => act("cancelClass", cancelClass, t.id, text)} onBack={back} onDone={close}
        after={[n ? `${n === 1 ? "A pessoa inscrita recebe" : `As ${n} pessoas inscritas recebem`} um aviso com o motivo.` : "Ninguém se inscreveu, então ninguém é avisado.", "A turma some de Cursos para quem não se inscreveu.", "Não dá para voltar atrás. Se precisar, crie outra turma."]}>
        <Total label={classWhen(t)} value={t.name} />
      </Decide>
    ) : (
      <>
        <Total label={`${state}. ${classWhen(t)}`} value={t.name} art={t.curso ? <RoleArt role={t.curso} /> : undefined} late={!t.canceled && over(t) && unmarked(t) > 0} />
        {on && !t.canceled && <Flags items={["concluiu", "presente", "faltou", "inscrita"].filter((s) => counts[s]).map((s) => `${markName(s)}: ${counts[s]}`)} />}
        {t.canceled && <About items={[["Motivo do cancelamento", sentence(t.reason)]]} />}
        {(canEdit(t) || (on && n > 0 && !t.canceled)) && <Foot>
          {on && n > 0 && <Button full onClick={() => setStep("chamada")}>{unmarked(t) ? "Marcar quem veio" : "Mudar as marcas"}</Button>}
          {canEdit(t) && <Button full variant={on ? "secondary" : "primary"} onClick={onEdit}>Mudar a turma</Button>}
        </Foot>}
        <Facts rows={[["Duração", spanText(t.hours)], ["Endereço", t.place], ["O que levar", t.how], ["Ao concluir", t.curso ? freesText(t) : "Só o certificado de presença"]]} />
        {t.text && <Soft>{t.text}</Soft>}
        <Part title={n ? `Inscritos, ${n.toLocaleString("pt-BR")}` : "Inscritos"}>
          {n ? <Paged items={t.people} size={10} label="Páginas dos inscritos">{(slice) => <Names items={slice.map((p) => ({ id: p.conta, name: p.name, face: true, foto: p.foto, text: on ? markName(p.stage) : "" }))} />}</Paged> : <Soft>Ninguém se inscreveu{on ? "" : " ainda"}.</Soft>}
        </Part>
        {canEdit(t) && !counts.concluiu && <Foot><Button full variant="secondary" onClick={() => setStep("cancelar")}>Cancelar a turma</Button></Foot>}
      </>
    )}</Sheet>
  );
}
