"use client";
/**
 * Insurance: folha do seguro de acidentes, para abrir de qualquer tela.
 *
 * mission  opcional: mostra o horário coberto nesta missão e já deixa ela escolhida no pedido
 * ask      false mostra só as regras, sem o formulário (na área da empresa, por exemplo)
 * O pedido fica em settings.pedidos, no formato dos outros: { id, tipo: "seguro", texto, data }, mais
 * dados: { missao, lugar, dia, texto }, cada resposta separada. Quem responde é o suporte, na mesma conversa.
 */
import { useId, useState } from "react";
import Problem from "@/components/app/Problem/Problem";
import Talk from "@/components/app/Support/Talk";
import { STAGES, ticketsOf } from "@/components/app/Support/tickets";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import EMERGENCY from "@/lib/emergency";
import { dayShort, endOf, hourText, hoursUntil, role, shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { COVER } from "@/lib/rules";
import { mineOf } from "@/lib/worker";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import styles from "./Insurance.module.css";

export const KIND = "seguro";
const YES = ["Acidente dentro da loja, durante a missão.", "Acidente no caminho de ida ou de volta.", `De ${COVER} horas antes do início até ${COVER} horas depois do fim.`];
const NO = ["Missão cancelada ou que você não reservou.", "Desvio do caminho para resolver outra coisa.", "Doença que não veio de um acidente.", "Celular, roupa e outros objetos."];
const TBD = "Exemplo, a definir";
const DATA = ["Seguradora", "Valores", "Contato"];
const PLACES = [{ id: "loja", name: "Na loja" }, { id: "caminho", name: "No caminho" }];
const NONE = "nenhuma";
const LEAST = 10;
const LAST = 12;
const samu = EMERGENCY.find((e) => e.id === "samu");

const nameOf = (m) => `${role(m.role).name}, ${m.place}, ${dayShort(m.date)}`;
/** Missões que já entraram no período coberto, da mais nova para a mais antiga. */
const recent = (missions) => mineOf(missions).filter(({ m }) => !m.canceled && hoursUntil(m) <= COVER).map(({ m }) => m).reverse().slice(0, LAST);

function Claim({ mission, onDone }) {
  const id = useId();
  const { missions } = useDemo();
  const [{ pedidos }, save] = useSettings();
  const { run, status, problem, clear } = useAction();
  const list = recent(missions); // só as que o seguro já cobre: a que ainda vai começar não entra
  const [pick, setPick] = useState((list.find((m) => m.id === mission?.id) || (mission ? null : list[0]))?.id || NONE);
  const [day, setDay] = useState(today());
  const [place, setPlace] = useState("loja");
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const okDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= today();
  const okText = text.trim().length >= LEAST;
  const send = async (e) => {
    e?.preventDefault();
    setTried(true);
    if (!okDay || !okText) return;
    const m = list.find((x) => x.id === pick);
    const where = PLACES.find((p) => p.id === place).name;
    const dados = { missao: m?.id ?? null, lugar: place, dia: day, texto: text.trim() };
    const add = () => mustSave(save("pedidos", [{ id: Date.now(), tipo: KIND, dados, texto: `${where}, em ${shortDate(day)}. ${m ? `${nameOf(m)}. ` : ""}${text.trim()}`, data: today() }, ...pedidos]));
    if (!(await run(() => act("claimInsurance", add)))) return;
    notify("Pedido registrado.");
    onDone();
  };
  return (
    <form className={styles.form} noValidate onSubmit={send}>
      <div className={styles.field}><h4>Em qual missão?</h4><Select label="Missão" options={[...list.map((m) => [m.id, nameOf(m)]), [NONE, list.length ? "Outra missão" : "Não está na lista"]]} value={pick} onChange={setPick} /></div>
      <div className={styles.field}><h4>Onde foi?</h4><Segmented label="Onde foi" options={PLACES} value={place} onChange={setPlace} /></div>
      <TextField tight label="Dia do acidente" type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)} state={okDay ? "idle" : "error"} error="Escolha hoje ou um dia que já passou." />
      <div className={styles.field}>
        <label htmlFor={id}>O que aconteceu?</label>
        <textarea id={id} rows={4} maxLength={500} value={text} aria-invalid={tried && !okText} aria-describedby={`${id}-n`} onChange={(e) => setText(e.target.value)} />
        <p id={`${id}-n`} className={tried && !okText ? styles.bad : styles.soft} role={tried && !okText ? "alert" : undefined}>Escreva pelo menos {LEAST} letras.</p>
      </div>
      {/* a missão saiu do alcance: o relato fica, só a escolha dela volta ao começo */}
      <Problem problem={problem} onRetry={() => send()} onRefresh={() => { setPick(NONE); clear(); }} />
      <Button full type="submit" status={status}>Registrar pedido</Button>
      <p className={styles.soft}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>
    </form>
  );
}

export default function Insurance({ mission, ask = true, onClose }) {
  const [{ pedidos }, save] = useSettings();
  const [form, setForm] = useState(false);
  const [talk, setTalk] = useState("");
  const { run, problem } = useAction();
  const mine = ask ? ticketsOf({ chamados: [], pedidos }) : [];
  const drop = async (p) => { if (await run(() => act("dropInsurance", () => mustSave(save("pedidos", pedidos.filter((x) => x.id !== p.id)))))) notify("Pedido retirado."); };
  const steps = [
    `Cuide de você primeiro. Se for grave, ligue ${samu.number}.`,
    "Avise quem é responsável na loja, ou peça para alguém avisar.",
    "Guarde fotos, nomes de quem viu e os papéis do atendimento.",
    ask ? "Registre o pedido aqui e conte o que aconteceu." : "A pessoa registra o pedido no aplicativo dela.",
    "A seguradora analisa e responde. O prazo ainda será definido.",
  ];
  return (
    <Sheet title="Seguro de acidentes" onClose={onClose}>
      <p className={styles.warn}><strong>Ainda não está valendo.</strong> Esta tela é uma demonstração: nenhum seguro foi contratado.</p>
      <section className={styles.time}>
        <h3>Quando cobre</h3>
        <div className={styles.track} aria-hidden="true"><i /><b><i /></b><i /></div>
        <ul>
          <li><strong>{COVER} horas antes</strong>{mission ? `Desde as ${hourText((mission.start - COVER + 24) % 24)}` : "No caminho de ida"}</li>
          <li><strong>Missão</strong>{mission ? `${hourText(mission.start)} às ${hourText(endOf(mission))}` : "Dentro da loja"}</li>
          <li><strong>{COVER} horas depois</strong>{mission ? `Até as ${hourText(endOf(mission) + COVER)}` : "No caminho de volta"}</li>
        </ul>
      </section>
      <section className={styles.part}><h3>O que cobre</h3><ul className={styles.yes}>{YES.map((t) => <li key={t}>{t}</li>)}</ul></section>
      <section className={styles.part}><h3>O que não cobre</h3><ul>{NO.map((t) => <li key={t}>{t}</li>)}</ul></section>
      <section className={styles.part}>
        <h3>Como acionar</h3>
        <ol>{steps.map((t) => <li key={t}>{t}</li>)}</ol>
        {ask && <a className={styles.call} href={`tel:${samu.number}`}>Ligar para o {samu.name}, {samu.number}</a>}
      </section>
      {ask && (form
        ? <section className={styles.part}><h3>Novo pedido</h3><Claim mission={mission} onDone={() => setForm(false)} /></section>
        : <Button full onClick={() => setForm(true)}>Registrar um acidente</Button>)}
      {mine.length > 0 && (
        <section className={styles.part}>
          <h3>Seus pedidos</h3>
          <ul className={styles.asks}>{mine.map((p) => <li key={p.id}><div><strong>{STAGES[p.stage]}</strong><p>{p.texto}</p><p className={styles.soft}>Pedido {String(p.id).slice(-6)}, de {shortDate(p.data)}.{p.conversa?.length > 0 && p.conversa.at(-1).de === "suporte" && " O suporte respondeu."}</p>
              <button type="button" onClick={() => setTalk(p.key)}>Abrir conversa<span className="sr-only"> do pedido {String(p.id).slice(-6)}</span></button></div>
            <button type="button" onClick={() => drop(p)}>Retirar<span className="sr-only"> pedido {String(p.id).slice(-6)}</span></button></li>)}</ul>
          <Problem problem={problem} />
        </section>
      )}
      <section className={styles.part}><h3>Dados do seguro</h3><dl>{DATA.map((d) => <div key={d}><dt>{d}</dt><dd>{TBD}</dd></div>)}</dl>
        <p className={styles.soft}>As regras acima são um exemplo. Vale o que estiver no contrato do seguro, quando ele existir.</p></section>
      {talk && <Talk ticket={talk} onClose={() => setTalk("")} />}
    </Sheet>
  );
}
