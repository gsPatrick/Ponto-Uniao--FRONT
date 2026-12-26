"use client";
/** Um caso: o que cada lado disse, a decisão em botões e o que muda com ela, antes de confirmar. */
import { useState } from "react";
import { About, Decide, Facts, MathRows, Part, Person } from "@/components/admin/Kit";
import Select from "@/components/atoms/Select/Select";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { CASE, casePlace, missionDay, resultText } from "@/lib/admin/missions";
import { until } from "@/lib/admin/queues";
import { unitText } from "@/lib/admin/units";
import { feeOf } from "@/lib/fee";
import { clock, sentence, spanText } from "@/lib/missions";
import { DENIED } from "@/lib/rules";
import { act } from "@/services/act";
import { decideDenied, decideExcuse, decideHours, hoursError, hoursOf, pauseDays } from "@/services/admin/missoes";
import styles from "./AdminCases.module.css";

const WAYS = { horas: [["pessoa", "Horário da pessoa"], ["loja", "Horário da loja"], ["outro", "Outro horário"]], entrada: [["certa", "Não conta como falta"], ["falta", "Conta como falta"]], falta: [["aceitar", "Aceitar"], ["negar", "Não aceitar"]] };
const ASK = { horas: "Qual horário vale?", entrada: "Como fica?", falta: "Aceita a justificativa?" };
const WHY = {
  pessoa: ["O check-in confirma o horário da pessoa", "A loja não mostrou outro horário"], loja: ["O check-out confirma o horário da loja", "A pessoa não mostrou outro horário"], outro: ["Os registros mostram este horário", "Os dois lados concordaram com este horário"],
  certa: ["A pessoa mostrou que esteve na loja", "O lugar já estava ocupado", "Pediram outra função no dia"], falta: ["A pessoa não mostrou que esteve na loja", "A pessoa não aceitou o que estava na missão"],
  aceitar: ["Problema de saúde", "Emergência na família", "Problema no transporte"], negar: ["Faltou contar o que aconteceu", "O motivo não justifica a falta"],
};
const DONE = { pessoa: "Horas decididas.", loja: "Horas decididas.", outro: "Horas decididas.", certa: "Decidido: não conta como falta.", falta: "Decidido: conta como falta.", aceitar: "Justificativa aceita.", negar: "Justificativa não aceita." };
const FINAL = "Depois de confirmar, não dá para voltar atrás.", said = (t) => t.replace(":", "h").replace("h00", "h").replace(/^0(?=\d)/, "");
const TIMES = Array.from({ length: 96 }, (_, i) => clock(i / 4)), span = (s) => `${said(s.from)} às ${said(s.to)}`;

/** O que acontece ao confirmar, por decisão. */
function afterOf(x, way) {
  const both = `${x.nome} e a loja recebem um aviso com o motivo.`, hours = ["As horas ficam confirmadas, e o valor entra no próximo Pix da semana.", both, FINAL];
  if (x.tipo === "horas") return hours;
  if (way === "certa") return ["A pessoa continua podendo reservar.", "O valor do lugar volta para a loja.", both, FINAL];
  if (way === "falta") return [`A pessoa fica sem reservar por ${unitText(x.pausa ?? pauseDays(x.vez), "dias")}.${x.vez > 1 ? ` É a ${x.vez}ª falta recente dela.` : ""}`, "O valor do lugar volta para a loja.", both, "Se for engano, dá para desfazer em Faltas."];
  if (way === "aceitar") return ["A falta deixa de contar.", x.suspensao ? "A suspensão desta falta termina agora." : "A suspensão desta falta já tinha terminado.", "Se houver uma falta mais nova, a suspensão dela pode ficar menor.", both, FINAL];
  return ["A falta continua contando.", x.suspensao ? `A pessoa fica sem reservar ${until(x.suspensao.ate)}.` : "A suspensão desta falta já terminou.", both, "A pessoa pode explicar de novo."];
}
const Side = ({ name, title, small, text }) => <div><h3>{name}</h3>{title && <strong>{title}</strong>}{small && <small>{small}</small>}<p>{text ? sentence(text) : "Não escreveu nada."}</p></div>;
const Time = ({ label, value, onChange }) => <div><span aria-hidden="true">{label}</span><Select label={label} options={[...new Set([...TIMES, value])].sort().map((t) => [t, said(t)])} value={value} onChange={onChange} /></div>;

export default function CaseSheet({ x, onClose }) {
  const hourly = x.tipo === "horas", { caso, mission: m } = x, [way, setWay] = useState(""), [from, setFrom] = useState(hourly ? caso.from : ""), [to, setTo] = useState(hourly ? caso.offer.to : "");
  const first = x.nome.split(" ")[0], h = hourly && way ? hoursOf(x, way, from, to) : null, wrong = h ? hoursError(x, h) : "", pay = h ? Math.round(m.rate * h.hours * 100) / 100 : 0, fee = feeOf(pay, m.taxa);
  const run = ({ text }) => (hourly ? act("decideHours", decideHours, x.id, way, text, from, to) : x.tipo === "entrada" ? act("decideDenied", decideDenied, x.id, way, text) : act("decideExcuse", decideExcuse, x.id, way, text));
  return (
    <Sheet title={CASE[x.tipo]} onClose={onClose}>{(close) => (
      <>
        <Person name={x.nome} foto={x.foto} text={casePlace(x)} />
        <Facts rows={[["Missão", m.name], ["Quando", missionDay(m)], ["Combinado", spanText(m.hours)], ["Faltas recentes", x.tipo === "falta" && String(x.vez)]]} />
        <div className={styles.sides}>
          <Side name={`${first} diz`} title={hourly ? span(caso) : DENIED.find(([id]) => id === caso.reason)?.[1]} small={hourly && spanText(caso.hours)} text={caso.text} />
          {x.tipo !== "falta" && <Side name="A loja diz" title={hourly && span(caso.offer)} small={hourly && spanText(caso.offer.hours)} text={hourly ? caso.offer.text : caso.reply} />}
        </div>
        {x.feito ? <About items={[[resultText(x), sentence(x.motivo)], ...(x.horas ? [["Horário que valeu", `${span(x.horas)}, ${spanText(x.horas.hours)}`]] : [])]} /> : (
          <>
            <div className={styles.ways}><h3>{ASK[x.tipo]}</h3><Chips label="Sua decisão" options={WAYS[x.tipo]} value={way} onChange={setWay} /></div>
            {way && <Decide key={way} reasons={WHY[way].map((t, i) => [`${way}-${i}`, t])} after={afterOf(x, way)} action="Confirmar decisão" done={DONE[way]} ready={!wrong} onRun={run} onDone={close}>
              {way === "outro" && <div><div className={styles.clock}><Time label="Entrou" value={from} onChange={setFrom} /><Time label="Saiu" value={to} onChange={setTo} /></div>{wrong && <p className={styles.wrong} role="alert">{wrong}</p>}</div>}
              {h && !wrong && <Part title="Como fica o valor"><MathRows rows={[["Tempo que vale", spanText(h.hours)], [`${first} recebe`, pay], ["Taxa da loja", fee, "+"], ["A loja paga", Math.round((pay + fee) * 100) / 100]]} /></Part>}
            </Decide>}
          </>
        )}
      </>
    )}</Sheet>
  );
}
