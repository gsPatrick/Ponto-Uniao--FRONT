"use client";
/** Valores retidos: um ganho parado até a equipe decidir se paga inteiro ou com desconto. */
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { About, Amount, Blank, Decide, Facts, Filters, Foot, Head, List, Person, Row, Sum, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { HELD_STATE, OPEN_TABS, dayOf, jobText, openList, total } from "@/lib/admin/money";
import { waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { sentence } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { cutHeld, releaseHeld, retidosNow } from "@/services/admin/dinheiro";
import styles from "./Money.module.css";

const CUT = [["horas", "As horas trabalhadas foram menos"], ["repetido", "O valor foi contado duas vezes"], ["acordo", "Combinado com a pessoa"]];
const paid = (r) => Math.round((r.valor - (r.desconto || 0)) * 100) / 100, whenOf = (r) => (r.feito ? { text: `Decidido ${dayOf(r.fim)}` } : waitOf(r));
function Held({ r, onClose }) {
  const [step, setStep] = useState(""), [cut, setCut] = useState(Math.min(10, r.valor)), back = () => setStep(""), w = whenOf(r);
  return (
    <Sheet title={step === "liberar" ? "Liberar valor" : step ? "Descontar uma parte" : "Valor retido"} onClose={onClose}>{(close) => step === "liberar" ? (
      <Decide action={`Liberar ${brl(r.valor)}`} done="Valor liberado. A pessoa foi avisada." onRun={() => act("releaseHeld", releaseHeld, r.id)} onBack={back} onDone={close} after={["O valor inteiro entra no próximo Pix da pessoa.", "Ela recebe um aviso.", "Não dá para desfazer."]}><p>{r.nome} trabalhou, e está tudo certo com esta missão?</p></Decide>
    ) : step ? (
      <Decide ask="Por que descontar?" reasons={CUT} action={`Descontar ${brl(cut)}`} done="Desconto registrado. A pessoa foi avisada." ready={cut > 0} onRun={({ text }) => act("cutHeld", cutHeld, r.id, cut, text)} onBack={back} onDone={close}
        after={[cut < r.valor ? `${brl(paid({ ...r, desconto: cut }))} entram no próximo Pix da pessoa.` : "A pessoa não recebe nada por esta missão.", "Ela recebe um aviso e lê o motivo.", "Não dá para desfazer."]}><p>O valor da missão é {brl(r.valor)}. Quanto tirar?</p><Amount label="Quanto descontar" value={cut} unit="R$" min={0.01} max={r.valor} step={0.01} onChange={setCut} /></Decide>
    ) : (
      <>
        <Person name={r.nome} text={HELD_STATE[r.situacao]} />
        <Total label={r.feito ? "Foi para a pessoa" : w.text} value={r.feito ? paid(r) : r.valor} late={w.late} />
        <About items={[["Por que está parado", sentence(r.motivo)], r.texto && ["O que a pessoa disse", r.texto], r.porque && ["Motivo do desconto", sentence(r.porque)]].filter(Boolean)} />
        {!r.feito && <Foot><Button full onClick={() => setStep("liberar")}>Pagar tudo</Button><Button full variant="secondary" onClick={() => setStep("descontar")}>Descontar uma parte</Button></Foot>}
        <Facts rows={[["Loja", r.item.place], ["Missão", jobText(r.item)], ["Valor da missão", brl(r.valor)], ["Desconto", r.desconto > 0 && brl(r.desconto)], ["Parado desde", dayOf(r.desde).replace(/^./, (c) => c.toUpperCase())]]} />
      </>
    )}</Sheet>
  );
}
export default function AdminHeld() {
  const router = useRouter(), all = useAdmin(retidosNow), f = useFilters({ tabs: OPEN_TABS.map(([id]) => id) }), { tab, query } = f, list = useMemo(() => openList(all, { tab, query }, (r) => `${r.nome} ${r.item.place}`), [all, tab, query]), one = f.open && all.find((r) => r.id === f.open);
  return (
    <>
      <Head title="Valores retidos" text="Ganhos parados porque algo não bateu. Decida se a pessoa recebe tudo ou uma parte."><div className={styles.top}><Button variant="secondary" onClick={() => router.push("/admin/pessoas")}>Segurar um ganho</Button></div></Head>
      <Filters tabs={OPEN_TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum art={tab === "abertos" ? "cadeado" : "feito"} label={tab === "abertos" ? "Total parado" : "Total que foi para as pessoas"} value={total(list, (r) => (tab === "abertos" ? r.valor : paid(r)))}><b>{plural(list.length, "valor", "valores")}</b> de {plural(new Set(list.map((r) => r.conta)).size, "pessoa", "pessoas")}</Sum>}
      {list.length || query ? <List label="Lista de valores retidos" search="Buscar pelo nome" items={list} filters={f} row={(r) => { const w = whenOf(r); return <Row key={r.id} name={r.nome} text={r.item.place} flags={r.situacao === "contestado" ? [["A pessoa contestou", true]] : r.situacao === "descontado" ? [[`Desconto de ${brl(r.desconto)}`, false]] : []} when={w.text} late={w.late} value={r.feito ? paid(r) : r.valor} onOpen={() => f.show(r.id)} />; }} />
        : <Blank done={tab === "abertos"}>{tab === "abertos" ? "Nenhum valor retido. Para segurar um, abra a ficha da pessoa e toque em Segurar um ganho." : "Os valores que você decidir ficam aqui."}</Blank>}
      {one && <Held key={one.id} r={one} onClose={() => f.show(null)} />}
    </>
  );
}
