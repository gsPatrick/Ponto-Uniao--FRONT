"use client";
/** Desfazer uma falta marcada por engano: a suspensão, a pontuação e o saldo da loja, tudo antes de confirmar. */
import { useState } from "react";
import { About, Decide, Facts, Foot, MathRows, Part, Person, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { casePlace, missionDay } from "@/lib/admin/missions";
import { ago, until } from "@/lib/admin/queues";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { undoAbsence } from "@/services/admin/missoes";

const WHY = [["engano", "A loja marcou a pessoa errada"], ["checkin", "A pessoa trabalhou, e o check-in falhou"], ["loja", "A loja pediu para desfazer"]];
export default function UndoSheet({ f, onClose }) {
  const [ask, setAsk] = useState(false), left = Math.round((f.saldo - f.cobra) * 100) / 100, other = f.outraSuspensao;
  return (
    <Sheet title={ask ? "Desfazer falta" : "Falta"} onClose={onClose}>{(close) => (
      <>
        <Person name={f.nome} foto={f.foto} text={casePlace(f)} />
        {ask ? (
          <Decide reasons={WHY} action="Desfazer a falta" done="Falta desfeita." onRun={({ text }) => act("undoAbsence", undoAbsence, f.id, text)} onBack={() => setAsk(false)} onDone={close}
            after={["A falta deixa de contar na pontuação.", f.suspensao ? "A suspensão desta falta termina agora." : "A suspensão desta falta já tinha terminado.", other && `Outra falta ainda deixa a pessoa sem reservar ${until(other.ate)}.`, "A loja volta a pagar o lugar e ainda confirma as horas.", "A pessoa e a loja recebem um aviso com o motivo.", "A reserva que caiu por causa da falta não volta sozinha."]}>
            {f.saldo === null ? <Part title="Conta da loja"><MathRows rows={[["O lugar volta para a conta", f.cobra]]} /></Part> : <Part title="Saldo da loja"><MathRows rows={[["Saldo agora", f.saldo], ["Volta a pagar o lugar", f.cobra, "−"], [left < 0 ? "A loja fica devendo" : "Saldo depois", Math.abs(left)]]} /></Part>}
          </Decide>
        ) : (
          <>
            <Total label={`Marcada ${ago(f.marcadaEm)}`} value={f.suspensao ? "Sem poder reservar" : "Suspensão terminada"} />
            <Facts rows={[["Missão", f.mission.name], ["Quando", missionDay(f.mission)], ["Faltas recentes", String(f.vez)], ["Suspensão", f.suspensao && until(f.suspensao.ate).replace("até", "Até")], ["Valor do lugar", brl(f.cobra)]]} />
            {(f.justificativa || other) && <About items={[...(f.justificativa ? [["A pessoa enviou uma justificativa", "Ela está em Abertos. Se você desfizer a falta, a justificativa sai da lista."]] : []), ...(other ? [["Tem outra suspensão", `Por outra falta, ${until(other.ate)}.`]] : [])]} />}
            <Foot><Button full onClick={() => setAsk(true)}>Desfazer a falta</Button><p>Use quando a falta foi marcada por engano. Você confere tudo antes de confirmar.</p></Foot>
          </>
        )}
      </>
    )}</Sheet>
  );
}
