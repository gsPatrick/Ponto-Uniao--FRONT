"use client";
/** Contestações de valor: a pessoa acha que ganhou menos, ou a loja acha que pagou mais. A equipe responde. */
import { useMemo, useState } from "react";
import { About, Amount, Blank, Decide, Facts, Filters, Foot, Head, List, Person, Row, Sum, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { DISPUTE_KINDS, DISPUTE_STATE, OPEN_TABS, dayOf, jobText, openList, total } from "@/lib/admin/money";
import { waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { sentence } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { answerDispute, contestacoesNow } from "@/services/admin/dinheiro";

const YES = { ganho: [["horas", "Você trabalhou mais do que foi contado"], ["valor", "O valor por hora estava errado"]], fatura: [["horas", "A pessoa trabalhou menos do que foi cobrado"], ["valor", "O valor por hora estava errado"]] };
const NO = [["horario", "O horário confere com a entrada e a saída"], ["combinado", "O valor é o que foi publicado na missão"]], MAX = 100000;
const whenOf = (c) => (c.feito ? { text: c.situacao === "retirada" ? "Retirada" : "Respondida" } : waitOf(c));
function Dispute({ c, onClose }) {
  const shop = c.tipo === "fatura", rate = c.hours > 0 ? Math.round((c.valor / c.hours) * 100) / 100 : 0, [step, setStep] = useState(""), [value, setValue] = useState(rate || c.valor), back = () => setStep(""), w = whenOf(c), who = shop ? "A empresa" : "A pessoa";
  return (
    <Sheet title={step === "sim" ? "Aceitar contestação" : step ? "Negar contestação" : "Valor contestado"} onClose={onClose}>{(close) => step ? (
      <Decide key={step} ask="Resposta para quem contestou" reasons={step === "sim" ? YES[c.tipo] : NO} action={step === "sim" ? `${shop ? "Devolver" : "Pagar mais"} ${brl(value)}` : "Negar"} done={`Resposta enviada. ${who} foi avisada.`} ready={step !== "sim" || value > 0} onRun={({ text }) => act("answerDispute", answerDispute, c.id, { aceitar: step === "sim", credito: value, resposta: text })} onBack={back} onDone={close}
        after={step === "sim" ? [shop ? `${brl(value)} voltam para o saldo da empresa.` : `${brl(value)} a mais entram no próximo Pix da pessoa.`, `${who} recebe a sua resposta.`, "Não dá para desfazer."] : ["O valor fica como está.", `${who} recebe a sua resposta.`, "Não dá para desfazer."]}>
        {step === "sim" && <><p>{shop ? `Foram cobrados ${brl(c.valor)}. Quanto devolver?` : `A pessoa recebeu ${brl(c.valor)}. Quanto falta pagar?`}{rate > 0 && ` Uma hora desta missão vale ${brl(rate)}.`}</p><Amount label={shop ? "Quanto devolver" : "Quanto pagar a mais"} value={value} unit="R$" min={0.01} max={shop ? c.valor : MAX} step={0.01} onChange={setValue} /></>}
      </Decide>
    ) : (
      <>
        <Person name={c.de} text={shop ? "Empresa contestou a cobrança" : "Pessoa contestou o ganho"} />
        <Total label={c.feito ? DISPUTE_STATE[c.situacao] : w.text} value={c.valor} late={w.late} />
        <About items={[["Motivo", sentence(c.motivo)], c.texto && [`O que ${shop ? "a empresa" : "a pessoa"} disse`, c.texto], c.resposta && ["Resposta da equipe", sentence(c.resposta)]].filter(Boolean)} />
        {!c.feito && <Foot><Button full onClick={() => setStep("sim")}>{shop ? "Tem razão, devolver" : "Tem razão, pagar a diferença"}</Button><Button full variant="secondary" onClick={() => setStep("nao")}>O valor está certo</Button></Foot>}
        <Facts rows={[[shop ? "Unidade" : "Loja", c.loja], ["Missão", jobText({ ...c, start: undefined })], [shop ? "Valor cobrado" : "Valor recebido", brl(c.valor)], [shop ? "Devolvido à empresa" : "Pago a mais", c.credito > 0 && brl(c.credito)], ["Contestado", dayOf(c.desde).replace(/^./, (x) => x.toUpperCase())]]} />
      </>
    )}</Sheet>
  );
}
export default function AdminDisputes() {
  const all = useAdmin(contestacoesNow), f = useFilters({ tabs: OPEN_TABS.map(([id]) => id), kinds: DISPUTE_KINDS.map(([id]) => id) }), { tab, kind, query } = f;
  const here = useMemo(() => all.filter((c) => (tab === "fechados") === !!c.feito), [all, tab]), list = useMemo(() => openList(all, { tab, query, kind }, (c) => `${c.de} ${c.loja}`, DISPUTE_KINDS), [all, tab, kind, query]), one = f.open && all.find((c) => c.id === f.open);
  return (
    <>
      <Head title="Valores contestados" text="Quem recebeu ou pagou acha que o valor está errado. Veja a missão e responda." />
      <Filters tabs={OPEN_TABS} tab={tab} onTab={(t) => f.go(t)} kinds={here.length ? DISPUTE_KINDS.map(([id, name, test]) => [id, name, here.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={tab === "abertos" ? "pergunta" : "feito"} label={tab === "abertos" ? "Total das missões contestadas" : "Total devolvido ou pago a mais"} value={total(list, (c) => (tab === "abertos" ? c.valor : c.credito || 0))}><b>{plural(list.length, "contestação", "contestações")}</b></Sum>}
      {list.length || query ? <List label="Lista de contestações" search="Buscar pelo nome" items={list} filters={f} row={(c) => { const w = whenOf(c); return <Row key={c.id} name={c.de} text={`${sentence(c.motivo)} ${c.loja}`} flags={c.feito ? [[DISPUTE_STATE[c.situacao], false]] : []} when={w.text} late={w.late} value={c.valor} onOpen={() => f.show(c.id)} />; }} />
        : here.length ? <Blank action={{ name: "Ver todas", onClick: () => f.go(tab) }}>Nenhuma contestação deste tipo.</Blank> : <Blank done={tab === "abertos"}>{tab === "abertos" ? "Nenhum valor contestado. Quando alguém discordar de um valor, aparece aqui." : "As contestações respondidas ficam aqui."}</Blank>}
      {one && <Dispute key={one.id} c={one} onClose={() => f.show(null)} />}
    </>
  );
}
