"use client";
/** Saldos: quanto cada unidade tem, de onde veio e o que saiu. Aqui a equipe põe saldo e corrige um engano. */
import { useMemo, useState } from "react";
import Link from "next/link";
import { About, Amount, Blank, Decide, Filters, Foot, Head, Level, List, Part, Person, Row, Soft, Sum, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import useAdmin from "@/hooks/useAdmin";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import { MOVES, MOVE_NAME, balanceSheet, balances, dayOf, moveList, total } from "@/lib/admin/money";
import { unitText } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { today } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { addBalance, fixBalance, lowNow, movesOfCompany, saldosNow } from "@/services/admin/dinheiro";
import detail from "@/components/admin/Kit/Detail.module.css";
import styles from "./Money.module.css";

const TABS = [["acabando", "Acabando"], ["todas", "Todas"]], FIRST = 100, MAX = 1000000;
const ADD = [["combinado", "Devolução combinada com a loja"], ["fora", "Pagamento recebido por fora"], ["cortesia", "Cortesia do Ponto União"]], FIX = [["valor", "Entrou com o valor errado"], ["loja", "Entrou na loja errada"], ["repetido", "O mesmo valor entrou duas vezes"]];

function Add({ unit, onBack, close }) {
  const [value, setValue] = useState(FIRST);
  return (
    <Decide ask="De onde vem este saldo?" reasons={ADD} action={`Pôr ${brl(value)}`} done="Saldo adicionado. A empresa foi avisada." ready={value > 0} onRun={({ text }) => act("addBalance", addBalance, unit.id, value, text)} onBack={onBack} onDone={close}
      after={[`A unidade fica com ${brl(unit.saldo + value)} de saldo.`, "A empresa recebe um aviso e lê o motivo.", "Isto não cobra a empresa. Só ponha o que já está combinado."]}>
      <Amount label="Quanto pôr" value={value} unit="R$" min={1} max={MAX} onChange={setValue} />
    </Decide>
  );
}
function Fix({ unit, move, onBack, close }) {
  const [value, setValue] = useState(move.corrigivel), [sure, setSure] = useState(false), short = Math.round((value - Math.max(0, unit.saldo)) * 100) / 100, gone = short > 0;
  return (
    <Decide ask="O que aconteceu?" reasons={FIX} action={`Tirar ${brl(value)}`} done="Saldo corrigido. A empresa foi avisada." ready={value > 0 && (!gone || sure)} onRun={({ text }) => act("fixBalance", fixBalance, unit.empresa.id, move.id, value, text, gone)} onBack={onBack} onDone={close}
      after={[`A unidade fica com ${brl(unit.saldo - value)}${unit.saldo - value < 0 ? " e não publica até recarregar" : " de saldo"}.`, "A empresa recebe um aviso e lê o motivo.", "As missões já publicadas continuam."]}>
      <p>{MOVE_NAME[move.kind]} de {brl(move.value)}, {dayOf(move.at)}. Tire tudo ou só uma parte.</p>
      <Amount label="Quanto tirar" value={value} unit="R$" min={0.01} max={move.corrigivel} step={0.01} onChange={(v) => { setValue(v); setSure(false); }} />
      {gone && <div className={detail.alert} role="status"><h3>Faltam {brl(short)}</h3><p>A loja já usou parte deste saldo. Se continuar, ela fica devendo.</p><Checkbox checked={sure} onChange={setSure}>Corrigir mesmo assim</Checkbox></div>}
    </Decide>
  );
}
function Unit({ unit, recarga, onClose }) {
  const [step, setStep] = useState(null), [kind, setKind] = useState("todos"), moves = movesOfCompany(unit.empresa.id).itens.filter((m) => m.unit === unit.id), seen = moveList(moves, kind), back = () => setStep(null);
  return (
    <Sheet title={step === "por" ? "Pôr saldo" : step ? "Corrigir saldo" : "Saldo da unidade"} onClose={onClose}>{(close) => step === "por" ? <Add unit={unit} onBack={back} close={close} /> : step ? <Fix unit={unit} move={step} onBack={back} close={close} /> : (
      <>
        <Person name={unit.empresa.nome} text={unitText(unit.nome)} />
        <Total label={unit.saldo < 0 ? "A empresa deve" : "Saldo livre"} value={Math.abs(unit.saldo)} late={unit.saldo < 0} />
        <About items={[unit.reservado > 0 && [`${brl(unit.reservado)} reservados`, "Já separados para as missões publicadas. Não entram no saldo livre."], recarga && [`Recarga de ${brl(recarga.valor)}`, recarga.fase === "conferencia" ? "A empresa avisou que pagou, e falta você conferir." : "Pedida, ainda sem pagamento."]].filter(Boolean)} />
        <Foot>
          {recarga?.fase === "conferencia" && <Link className={styles.go} href={`/admin/recargas?abrir=${recarga.id}`}>Conferir a recarga</Link>}
          <Button full variant={recarga?.fase === "conferencia" ? "secondary" : "primary"} onClick={() => setStep("por")}>Pôr saldo</Button>
        </Foot>
        <Part title="Extrato">
          <div className={styles.kinds}><Chips label="Mostrar no extrato" options={MOVES.map(([id, name]) => [id, name]).filter(([id]) => id === "todos" || moveList(moves, id).length)} value={kind} onChange={setKind} /></div>
          <Paged items={seen} size={8} label="Páginas do extrato" reset={kind}>{(part) => <ul className={detail.names}>{part.map((m) => { const can = m.corrigivel > 0, body = <><span><strong>{MOVE_NAME[m.kind]}</strong>{m.text}. {dayOf(m.at).replace(/^./, (c) => c.toUpperCase())}{can && <em className={styles.fix}>Corrigir</em>}</span><b className={m.value > 0 ? "" : styles.out}>{m.value > 0 ? "+" : "−"}&nbsp;{brl(Math.abs(m.value))}</b></>; return <li key={m.id}>{can ? <button type="button" onClick={() => setStep(m)}>{body}</button> : body}</li>; })}</ul>}</Paged>
          <Soft>Dá para corrigir recargas e saldo posto pela equipe. Missão com horas erradas se acerta na própria missão.</Soft>
        </Part>
      </>
    )}</Sheet>
  );
}
export default function AdminBalances() {
  const units = useAdmin(saldosNow), low = useAdmin(lowNow), f = useFilters({ tabs: TABS.map(([id]) => id) }), { tab, query } = f, sheet = useExport();
  const top = useMemo(() => new Map(low.itens.map((x) => [x.unidade.id, x.recarga])), [low]), here = useMemo(() => (tab === "acabando" ? units.filter((u) => top.has(u.id)) : units), [units, top, tab]), list = useMemo(() => balances(here, { query }), [here, query]);
  const one = f.open && units.find((u) => u.id === f.open), owes = total(list.filter((u) => u.saldo < 0), (u) => -u.saldo), free = total(list.filter((u) => u.saldo > 0), (u) => u.saldo), held = total(list, (u) => u.reservado);
  const note = (u) => { const r = top.get(u.id); return !r ? [] : [[r.fase === "conferencia" ? "Recarga para você conferir" : "Recarga pedida, sem pagamento", r.fase === "conferencia"]]; };
  return (
    <>
      <Head title="Saldos" text={tab === "acabando" ? `Unidades com menos de ${brl(low.minimo)}. Sem saldo, a loja não publica missão nova.` : "O saldo de cada unidade. Toque em uma para ver o extrato ou pôr saldo."} />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum label="Saldo livre das empresas" value={free} action={{ name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`saldos-${tab}-${today()}.csv`, () => balanceSheet(list)) }}><b>{plural(list.length, "unidade", "unidades")}</b>, com {brl(held)} reservados em missões{owes > 0 && <> e {brl(owes)} de saldo negativo</>}</Sum>}
      <Problem problem={sheet.problem} />
      {list.length || query ? <List label="Lista de saldos" search="Buscar empresa" items={list} filters={f} row={(u) => <Row key={u.id} name={u.empresa.nome} text={unitText(u.nome)} flags={note(u)} mid={u.saldo >= 0 && <Level at={u.saldo} of={low.minimo} alert={top.has(u.id)} text={!u.saldo ? "Vazio" : top.has(u.id) ? "Acabando" : "Com folga"} />} when={u.saldo < 0 ? "Saldo negativo" : u.reservado > 0 ? `${brl(u.reservado)} reservados` : "Nada reservado"} late={u.saldo < 0} value={u.saldo < 0 ? `−\u00a0${brl(-u.saldo)}` : u.saldo} onOpen={() => f.show(u.id)} />} />
        : units.length ? <Blank done action={{ name: "Ver todas", onClick: () => f.go("todas") }}>Nenhuma unidade com saldo acabando.</Blank> : <Blank>Quando uma empresa fizer a primeira recarga, o saldo dela aparece aqui.</Blank>}
      {one && <Unit key={one.id} unit={one} recarga={top.get(one.id)} onClose={() => f.show(null)} />}
    </>
  );
}
