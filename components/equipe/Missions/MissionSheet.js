"use client";
/** Uma missão por dentro: valores, pessoas e as regras que valem para ela. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { Row, Rows } from "@/components/app/Page/Page";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Applied from "@/components/equipe/Kit/Applied";
import UndoAbsence from "./UndoAbsence";
import { Facts, Note, Part } from "@/components/equipe/Kit/Kit";
import { missionMoney, missionState, missionWhen, PERSON } from "@/lib/equipe/say";
import { jobName } from "@/lib/equipe/samples";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";

export default function MissionSheet({ v, m, onClose }) {
  const money = missionMoney(m), free = m.seats - m.pessoas.length;
  const [undo, setUndo] = useState(null);
  return (
    <Sheet title={jobName(m.role)} onClose={onClose}>
      <Facts items={[["Empresa", v.empresa(m.empresa).nome], ["Loja", v.unidade(m.empresa, m.unidade)], ["Quando", missionWhen(m)], ["Situação", missionState(m)[1]], ["Cada pessoa recebe", brl(money.each)], ["Custo da empresa", brl(money.cost)], ["Reservado do saldo", money.held ? brl(money.held) : ""], ["Taxa já ganha", money.fee ? brl(money.fee) : ""], ["Taxa que pode entrar", money.heldFee ? brl(money.heldFee) : ""]]} />
      <Part title="Pessoas">
        {m.pessoas.length > 0 && <Rows>{m.pessoas.map((p) => <Row key={p.id} title={p.nome || v.pessoa(p.id).nome} text={p.status === "falta" ? "Faltou" : p.ok ? "Horas confirmadas" : ""}>{p.status === "falta" ? <Button variant="secondary" onClick={() => setUndo(p)}>Desfazer falta</Button> : PERSON[p.status] || "Reservou"}</Row>)}</Rows>}
        {free > 0 && <Note>{count(free, "lugar livre", "lugares livres")}.</Note>}
      </Part>
      <Applied version={m.versao} ids={["COMPANY_FEE", "BOOK_AHEAD", "CHECKIN_FROM", "TOLERANCE", "CONFIRM_FROM", "CONFIRM_UNTIL", "CANCEL_UNTIL", "PAUSE_DAYS"]} />
      {undo && <UndoAbsence v={v} m={m} p={undo} onClose={() => setUndo(null)} />}
    </Sheet>
  );
}
