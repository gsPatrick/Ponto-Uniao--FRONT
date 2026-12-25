"use client";
/** Vários Pix feitos de uma vez. Um que mudou no caminho fica de fora e não atrapalha os outros. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Paged from "@/components/molecules/Paged/Paged";
import { Row, Rows } from "@/components/app/Page/Page";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Note } from "@/components/equipe/Kit/Kit";
import { cents, sum } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { payMany } from "@/services/equipe/actions";

export default function Batch({ v, list, left, onDone, onClose }) {
  const [start] = useState(left);
  const [out, setOut] = useState(null);
  const total = sum(list, "total"), people = (n) => count(n, "pessoa", "pessoas");
  const work = () => { const kept = payMany(list, v.pessoa); setOut(kept); };
  return (
    <Sheet title="Pix já feitos" onClose={onClose}>
      {(close) => out ? <Done title={out.length === list.length ? "Nada mudou" : "Pix marcados"} text={`${people(list.length - out.length)} ${list.length - out.length === 1 ? "já vê" : "já veem"} o valor como pago.${out.length ? ` ${people(out.length)} ficaram de fora porque o Pix mudou de situação. Confira na lista.` : ""}`} onClose={close} /> : (
        <>
          <Note>Marque só o que você já pagou no banco. Aqui o dinheiro não sai: a pessoa apenas passa a ver o Pix como feito.</Note>
          <Paged items={list} size={6} label="Páginas de pessoas">{(part) => <Rows>{part.map((r) => <Row key={r.id} title={v.pessoa(r.pessoa).nome}>{brl(r.total)}</Row>)}</Rows>}</Paged>
          <Decide name="payPix" options={[{ id: "feitos" }]} need={() => false} effect={() => <Effect lines={[["Pix marcados como feitos", `${list.length}, ${brl(total)}`], ["Falta pagar na semana", brl(start), brl(cents(start - total))]]} />} button={`Marcar ${brl(total)}`} run={work} onDone={onDone} />
        </>
      )}
    </Sheet>
  );
}
