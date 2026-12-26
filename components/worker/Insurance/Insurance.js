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
import { ticketsOf } from "@/components/app/Support/tickets";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { useConfig } from "@/services/config";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import EMERGENCY from "@/lib/emergency";
import { dayShort, endOf, hourText, hoursUntil, role, shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { useLive, valores } from "@/lib/regras-agora";
import { conta } from "@/lib/regras-texto/escrever";
import { frases, preencher } from "@/lib/regras-texto/frases";
import { APOIO, coverSrc, PASSO_DO_PEDIDO } from "@/lib/config/apoio";
import { COVER } from "@/lib/rules";
import { accidentDay, mineOf } from "@/lib/worker";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import { needPart } from "@/services/parts";
import { rulesNow, rulesOf } from "@/services/rules";
import styles from "./Insurance.module.css";

export const KIND = "seguro";
/** Antes e depois podem ser diferentes. Lido na hora: a equipe troca. */
const coverOf = ({ COVER_BEFORE = COVER, COVER_AFTER = COVER }) => [COVER_BEFORE, COVER_AFTER];
const hours = (n) => conta(n, "hora", "horas");
const filled = (list, live) => preencher(list, frases({ ...valores(), ...live }));
const PLACES = [{ id: "loja", name: "Na loja" }, { id: "caminho", name: "No caminho" }];
const NONE = "nenhuma";
const LEAST = 10;
const LAST = 12;
/** O telefone para chamar socorro. A equipe pode ter trocado a lista: sem o SAMU, vale o primeiro; sem nenhum, o texto não promete número. */
const rescue = () => EMERGENCY.find((e) => e.id === "samu") ?? EMERGENCY[0];

const nameOf = (m) => `${role(m.role).name}, ${m.place}, ${dayShort(m.date)}`;
/** Desligado, o seguro ainda vale para a missão publicada enquanto ele estava ligado. */
export const covered = (m) => !!rulesOf(m.ruleVersion, m.role).INSURANCE;
/** Missões que já entraram no período coberto, da mais nova para a mais antiga. */
const recent = (missions) => mineOf(missions).filter(({ m }) => !m.canceled && covered(m) && hoursUntil(m) <= coverOf(valores())[0]).map(({ m }) => m).reverse().slice(0, LAST);

function Claim({ mission, onDone }) {
  const id = useId();
  const max = useConfig().limites.relatoDeAcidente;
  const { missions } = useDemo();
  const [{ pedidos }, save] = useSettings();
  const { run, status, problem, clear } = useAction();
  const on = useLive().INSURANCE;
  const list = recent(missions); // só as que o seguro já cobre: a que ainda vai começar não entra
  const [pick, setPick] = useState((list.find((m) => m.id === mission?.id) || (mission && on ? null : list[0]))?.id || NONE);
  const [chosen, setDay] = useState(null);
  const day = chosen ?? accidentDay(list, pick); // até a pessoa escolher, acompanha a missão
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
    const add = () => { needPart(m ? covered(m) : rulesNow().values.INSURANCE); return mustSave(save("pedidos", [{ id: Date.now(), tipo: KIND, dados, texto: `${where}, em ${shortDate(day)}. ${m ? `${nameOf(m)}. ` : ""}${text.trim()}`, data: today() }, ...pedidos])); };
    if (!(await run(() => act("claimInsurance", add)))) return;
    notify("Pedido registrado.");
    onDone();
  };
  return (
    <form className={styles.form} noValidate onSubmit={send}>
      <div className={styles.field}><h4>Em qual missão?</h4><Select label="Missão" options={[...list.map((m) => [m.id, nameOf(m)]), ...(on ? [[NONE, list.length ? "Outra missão" : "Não está na lista"]] : [])]} value={pick} onChange={setPick} /></div>
      <div className={styles.field}><h4>Onde foi?</h4><Segmented label="Onde foi" options={PLACES} value={place} onChange={setPlace} /></div>
      <TextField tight label="Dia do acidente" type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)} state={okDay ? "idle" : "error"} error="Escolha hoje ou um dia que já passou." />
      <div className={styles.field}>
        <label htmlFor={id}>O que aconteceu?</label>
        <textarea id={id} rows={4} maxLength={max} value={text} aria-invalid={tried && !okText} aria-describedby={`${id}-n`} onChange={(e) => setText(e.target.value)} />
        <p id={`${id}-n`} className={tried && !okText ? styles.bad : styles.soft} role={tried && !okText ? "alert" : undefined}>Escreva pelo menos {LEAST} letras.</p>
      </div>
      {/* a missão saiu do alcance: o relato fica, só a escolha dela volta ao começo */}
      <Problem problem={problem} onRetry={() => send()} onRefresh={() => { setPick(NONE); clear(); }} />
      <Button full type="submit" status={status}>Registrar pedido</Button>
      {!LIVE && <p className={styles.soft}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>}
    </form>
  );
}

export default function Insurance({ mission, ask = true, onClose }) {
  const { suporte: { situacoes }, apoio: { seguro } } = useConfig();
  const [{ pedidos }, save] = useSettings();
  const [form, setForm] = useState(false);
  const [talk, setTalk] = useState("");
  const { run, problem } = useAction();
  const live = useLive(), { missions } = useDemo();
  // Desligado, só registra quem tem missão coberta pela regra antiga.
  const can = ask && (live.INSURANCE || recent(missions).length > 0);
  const mine = ask ? ticketsOf({ chamados: [], pedidos }) : [];
  const drop = async (p) => { if (await run(() => act("dropInsurance", () => mustSave(save("pedidos", pedidos.filter((x) => x.id !== p.id)))))) notify("Pedido retirado."); };
  const [before, after] = coverOf(live);
  const help = rescue();
  // O telefone do primeiro passo acompanha a lista de emergência, enquanto a equipe não escrever outro texto.
  const steps = seguro.passos.map((t, i) => (i === 0 && t === APOIO.seguro.passos[0] ? `Cuide de você primeiro. Se for grave, ${help ? `ligue ${help.number}` : "chame socorro"}.`
    : i !== PASSO_DO_PEDIDO || can ? t : ask ? "Conte ao suporte o que aconteceu." : seguro.passoEmpresa));
  return (
    <Sheet title="Seguro de acidentes" onClose={onClose}>
      {seguro.aviso && <p className={styles.warn}>{seguro.aviso}</p>}
      <section className={styles.time}>
        <h3>Quando cobre</h3>
        <div className={styles.track} aria-hidden="true"><i /><b><i /></b><i /></div>
        <ul>
          <li><strong>{hours(before)} antes</strong>{mission ? `Desde as ${hourText((mission.start - before + 24) % 24)}` : "No caminho de ida"}</li>
          <li><strong>Missão</strong>{mission ? `${hourText(mission.start)} às ${hourText(endOf(mission))}` : "Dentro da loja"}</li>
          <li><strong>{hours(after)} depois</strong>{mission ? `Até as ${hourText(endOf(mission) + after)}` : "No caminho de volta"}</li>
        </ul>
      </section>
      <section className={styles.part}><h3>O que cobre</h3><ul className={styles.yes}>{filled(seguro.cobre, live).map((t) => <li key={t}>{t}</li>)}</ul></section>
      <section className={styles.part}><h3>O que não cobre</h3><ul>{seguro.naoCobre.map((t) => <li key={t}>{t}</li>)}</ul></section>
      <section className={styles.part}>
        <h3>Como acionar</h3>
        <ol>{steps.map((t) => <li key={t}>{t}</li>)}</ol>
        {ask && help && <a className={styles.call} href={`tel:${help.number}`}>Ligar para {help.id === "samu" && "o "}{help.name}, {help.number}</a>}
      </section>
      {can && (form
        ? <section className={styles.part}><h3>Novo pedido</h3><Claim mission={mission} onDone={() => setForm(false)} /></section>
        : <Button full onClick={() => setForm(true)}>Registrar um acidente</Button>)}
      {mine.length > 0 && (
        <section className={styles.part}>
          <h3>Seus pedidos</h3>
          <ul className={styles.asks}>{mine.map((p) => <li key={p.id}><div><strong>{situacoes[p.stage]}</strong><p>{p.texto}</p><p className={styles.soft}>Pedido {String(p.id).slice(-6)}, de {shortDate(p.data)}.{p.conversa?.length > 0 && p.conversa.at(-1).de === "suporte" && " O suporte respondeu."}</p>
              <button type="button" onClick={() => setTalk(p.key)}>Abrir conversa<span className="sr-only"> do pedido {String(p.id).slice(-6)}</span></button></div>
            <button type="button" onClick={() => drop(p)}>Retirar<span className="sr-only"> pedido {String(p.id).slice(-6)}</span></button></li>)}</ul>
          <Problem problem={problem} />
        </section>
      )}
      <section className={styles.part}><h3>Dados do seguro</h3>
        {seguro.valendo ? <dl>{seguro.dados.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl> : <p>Seguradora, valores e contato aparecem aqui quando o seguro for contratado.</p>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {seguro.valendo && seguro.imagem && <img className={styles.image} src={coverSrc(seguro.imagem, ask ? "autonomo" : "empresa")} alt="Cartão ou folha do seguro" />}
        {seguro.nota && <p className={styles.soft}>{seguro.nota}</p>}</section>
      {talk && <Talk ticket={talk} onClose={() => setTalk("")} />}
    </Sheet>
  );
}
