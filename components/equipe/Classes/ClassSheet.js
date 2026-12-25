"use client";
/** Uma turma: dados, inscritos, editar e cancelar. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { Row, Rows } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Note, Part } from "@/components/equipe/Kit/Kit";
import { canMark, classState, classWhen, MARKS } from "@/lib/equipe/classes";
import { jobName } from "@/lib/equipe/samples";
import { when } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { cancelClass } from "@/services/equipe/actions";
import ClassForm from "./ClassForm";
import Roll from "./Roll";

const NAME = Object.fromEntries(MARKS);
export default function ClassSheet({ v, t, onClose }) {
  const [view, setView] = useState("");
  const [done, setDone] = useState(false);
  const n = t.people.length, marks = canMark(t), live = classState(t).id === "aberta";
  return (
    <Sheet title={done ? "Turma" : t.name} onClose={onClose}>
      {(close) => done ? <Done title="Turma cancelada" text={n ? `Avisamos ${count(n, "pessoa inscrita", "pessoas inscritas")}.` : "Ela saiu de Cursos."} onClose={close} /> : (
        <>
          <Facts items={[["Situação", classState(t).tag[1]], ["Motivo", t.reason], ["Quando", classWhen(t)], ["Endereço", t.place], ["O que levar", t.how], ["Libera ao concluir", t.curso ? jobName(t.curso) : "Nenhuma função"], ["Inscritos", `${n} de ${count(t.seats, "lugar", "lugares")}`]]} />
          {t.text && <p>{t.text}</p>}
          {marks && n > 0 && <Button full onClick={() => setView("roll")}>Marcar quem veio</Button>}
          <Part title="Inscritos">
            {n ? <Paged items={t.people} size={8} label="Páginas de inscritos">{(part) => <Rows>{part.map((p) => <Row key={p.id} title={p.name || v.pessoa(p.id).nome} text={`Desde ${when(p.on).toLowerCase()}`}>{NAME[p.stage] || ""}</Row>)}</Rows>}</Paged> : <Note>Ninguém se inscreveu ainda.</Note>}
            {!marks && n > 0 && !t.canceled && <Note>No dia da turma, você marca quem veio e quem concluiu.</Note>}
          </Part>
          {live && <Button full variant="secondary" onClick={() => setView("edit")}>Editar turma</Button>}
          {live && (view !== "cancel" ? <Button full variant="quiet" onClick={() => setView("cancel")}>Cancelar turma</Button>
            : <Decide name="cancelClass" options={[{ id: "cancelar" }]} hint="Quem se inscreveu vai ler." button="Cancelar a turma" effect={() => <Effect lines={[["Turma", "Aberta", "Cancelada"], ["Pessoas avisadas", String(n)]]} />} run={(_, why) => cancelClass(t, why)} onDone={() => setDone(true)} />)}
          {view === "edit" && <ClassForm t={t} onClose={() => setView("")} />}
          {view === "roll" && <Roll v={v} t={t} onClose={() => setView("")} />}
        </>
      )}
    </Sheet>
  );
}
