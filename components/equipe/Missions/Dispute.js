"use client";
/** Um caso: o que cada lado disse e a decisão da equipe. Quem discordou lê o motivo. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import Applied from "@/components/equipe/Kit/Applied";
import { Done, Effect, Facts } from "@/components/equipe/Kit/Kit";
import { cents, missionWhen, span, when } from "@/lib/equipe/say";
import { jobName } from "@/lib/equipe/samples";
import { dayName, spanText } from "@/lib/missions";
import { DENIED } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { decide } from "@/services/equipe/actions";
import styles from "./Dispute.module.css";

const TITLE = { horas: "Horas em disputa", negada: "Entrada negada", suspensao: "Suspensão contestada" };
const WAYS = {
  horas: [{ id: "pessoa", name: "A pessoa está certa" }, { id: "loja", name: "A loja está certa" }],
  negada: [{ id: "pessoa", name: "A pessoa está certa", text: "Não conta como falta." }, { id: "loja", name: "A loja está certa", text: "Conta como falta." }],
  suspensao: [{ id: "pessoa", name: "Tirar a suspensão", text: "A justificativa foi aceita." }, { id: "loja", name: "Manter a suspensão", text: "A justificativa não foi aceita." }],
};
export default function Dispute({ v, d, onClose }) {
  const [done, setDone] = useState("");
  const p = v.pessoa(d.pessoa), e = v.empresa(d.missao.empresa), first = p.nome.split(" ")[0], alone = d.tipo === "suspensao";
  const pay = (s) => cents(s.hours * d.missao.rate);
  const why = d.tipo === "negada" ? DENIED.find(([id]) => id === d.motivo)?.[1] || d.motivo : d.pediu.motivo;
  const until = alone && dayName(d.ate).toLowerCase();
  const effect = (w) => {
    if (d.tipo === "horas") { const s = w === "pessoa" ? d.pediu : d.loja; return <Effect lines={[["Horas que valem", spanText(s.hours)], [`${first} recebe`, brl(pay(s))], ["Entra no Pix", "Próximo repasse"]]} />; }
    if (d.tipo === "negada") return <Effect lines={[["Falta", w === "pessoa" ? "Não conta" : "Conta"], [`${first} pode reservar`, w === "pessoa" ? "Sim, normalmente" : "Só depois da suspensão"]]} />;
    return <Effect lines={w === "pessoa" ? [["Suspensão", `Até ${until}`, "Sem suspensão"]] : [["Suspensão", `Continua até ${until}`]]} />;
  };
  const Side = ({ name, side, title }) => (
    <section><h3>{name}</h3>
      {d.tipo === "horas" && <p className={styles.time}><strong>{span(side.from, side.to)}</strong>{spanText(side.hours)}, {brl(pay(side))}</p>}
      {title && <p><strong>{title}</strong></p>}<p>{side.texto || "Não escreveu nada."}</p>
    </section>
  );
  return (
    <Sheet title={done ? "Caso" : TITLE[d.tipo]} onClose={onClose}>
      {(close) => done ? <Done title="Caso decidido" text={alone ? `${p.nome} já pode ler a decisão.` : `${p.nome} e ${e.nome} já podem ler a decisão.`} onClose={close} /> : (
        <>
          <Facts items={[["Pessoa", p.nome], ["Nota e missões", p.nota ? `${p.nota.toLocaleString("pt-BR")} em ${p.feitas} missões` : ""], ["Empresa", e.nome], ["Missão", `${jobName(d.missao.role)}, ${missionWhen(d.missao).toLowerCase()}`], ["Chegou em", when(d.em)]]} />
          <div className={styles.sides}><Side name={p.nome} side={d.pediu} title={why} />{!alone && <Side name={e.nome} side={d.loja} />}</div>
          {d.decisao ? <Effect title="Decisão" lines={[["Ficou", WAYS[d.tipo][d.decisao.certa ? 0 : 1].name], ["Em", when(d.decisao.em)]]}><p>{d.decisao.motivo}</p></Effect>
            : <Decide name="decide" options={WAYS[d.tipo]} hint={alone ? "A pessoa vai ler." : "A pessoa e a loja vão ler."} button="Decidir" effect={effect} run={(w, text) => decide(d, { pessoa: p.nome, empresa: e.nome }, w === "pessoa", text)} onDone={setDone} />}
          <Applied version={d.missao.versao} ids={d.tipo === "horas" ? ["TOLERANCE", "EXTRA_MAX"] : ["PAUSE_DAYS", "ABSENCE_WINDOW", "CANCEL_UNTIL"]} />
        </>
      )}
    </Sheet>
  );
}
