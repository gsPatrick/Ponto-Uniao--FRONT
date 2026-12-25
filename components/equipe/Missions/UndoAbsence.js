"use client";
/** Desfazer uma falta marcada por engano, depois do prazo da loja. Mostra tudo o que volta antes de confirmar. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Note } from "@/components/equipe/Kit/Kit";
import { absenceCost } from "@/lib/equipe/absence";
import { jobName } from "@/lib/equipe/samples";
import { cents, missionWhen } from "@/lib/equipe/say";
import { brl } from "@/lib/themes";
import { undoAbsence } from "@/services/equipe/actions";

const ONE = [{ id: "desfazer", name: "Desfazer a falta" }];
export default function UndoAbsence({ v, m, p, onClose }) {
  const [done, setDone] = useState(false);
  const nome = p.nome || v.pessoa(p.id).nome, empresa = v.empresa(m.empresa), cost = absenceCost(m, p);
  const saldo = empresa.unidades?.find((u) => u.id === m.unidade)?.saldo, left = cents((saldo ?? 0) - cost);
  const [was] = useState({ saldo, left });
  return (
    <Sheet title={done ? "Falta" : "Desfazer falta"} onClose={onClose}>
      {(close) => done ? <Done title="Falta desfeita" text={`${nome} já pode reservar, se não tiver outra suspensão.`} onClose={close} /> : (
        <>
          <Facts items={[["Pessoa", nome], ["Missão", jobName(m.role)], ["Loja", [empresa.nome, v.unidade(m.empresa, m.unidade)].filter(Boolean).join(", ")], ["Quando", missionWhen(m)]]} />
          <Decide name="undoAbsence" options={ONE} hint="A pessoa e a loja vão ler." button="Desfazer a falta"
            effect={() => (
              <Effect lines={[["Situação", "Faltou", "Confirmada"], ["Suspensão desta falta", "Termina agora"], ["Pontuação", "A falta deixa de contar"], ["Loja paga de novo o lugar", brl(cost)], ...(was.saldo === undefined ? [] : [["Saldo da loja", brl(was.saldo), brl(was.left)]])]}>
                {was.left < 0 && was.saldo !== undefined && <p>A loja fica devendo {brl(-was.left)}. A falta sai mesmo assim.</p>}
              </Effect>
            )}
            run={(_, why) => undoAbsence(m, p, { pessoa: nome, empresa }, why)} onDone={() => setDone(true)} />
          <Note>Suspensão por outra falta continua valendo. A reserva que caiu por causa desta não volta sozinha. Se a pessoa trabalhou, a loja ainda confirma as horas.</Note>
        </>
      )}
    </Sheet>
  );
}
