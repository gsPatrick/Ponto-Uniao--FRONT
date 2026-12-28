"use client";
/** Recargas: a empresa disse que pagou; o admin confere no banco e confirma. Só então vira saldo. */
import { useMemo, useState } from "react";
import { About, Alert, Blank, Decide, Facts, Filters, Foot, Head, List, Part, Person, Row, Sum, Timeline, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAdmin from "@/hooks/useAdmin";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import { PHASE, TOPUP_KINDS, TOPUP_TABS, dayOf, hourOf, isAuto, originOf, sideOf, topUpKinds, topUpSheet, topUpTab, topUpTabs, topUpValue, topUps, total, twoSides } from "@/lib/admin/money";
import { reais } from "@/lib/admin/pix";
import { cleanCode, codeTime } from "@/lib/admin/pixCode";
import { unitText, until, waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { today } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { confirmTopUp, recargasNow, refuseTopUp, saldosNow } from "@/services/admin/dinheiro";
import Odd from "@/components/admin/AdminEfi/Odd";
import NoKey from "./NoKey";
import Origin from "./Origin";
import Proof, { Band, ManualCard } from "./Proof";
import styles from "./Money.module.css";

const TEXT = { conferir: "Total que as empresas dizem ter pago", esperando: "Total pedido, ainda sem pagamento", conferidas: "Total que chegou" };
const NONE = { conferir: "Nenhuma recarga para conferir. Quando uma empresa avisar que pagou, aparece aqui.", esperando: "Nenhuma recarga esperando pagamento.", conferidas: "As recargas que você conferir ficam aqui." };
const REFUSE = [["extrato", "Não achamos o Pix no extrato"], ["ilegivel", "O comprovante não dá para ler"], ["outra", "O comprovante é de outro pagamento"]];
const whenOf = (r) => { if (r.fase === "conferencia") return waitOf(r); if (r.fase === "aguardando") return { text: until(r.venceEm).replace(/^./, (c) => c.toUpperCase()), late: false }; return { text: `${{ vencida: "Venceu", cancelada: "Cancelada" }[r.fase] || (isAuto(r) ? "Entrou" : "Conferida")} ${dayOf(r.conferidaEm || r.venceEm)}`, late: false }; };

/** Uma etiqueta só: quem confirma e, na manual, se o comprovante veio. */
const originFlag = (r, tab) => (isAuto(r) ? [originOf(r), false] : ["Manual" + (tab === "esperando" ? "" : r.comprovante ? ", com comprovante" : ", sem comprovante"), false]);
function Confirm({ r, saldo, onBack, close }) {
  const [how, setHow] = useState("certo"), [value, setValue] = useState(""), other = how === "outro", came = other ? reais(value) : r.valor, wrong = other && value && !(came > 0) ? "Escreva um valor, como 180,50." : other && came === r.valor ? "É o valor pedido. Escolha Chegou certo." : "", sum = !wrong && came > 0;
  const [code, setCode] = useState(""), [none, setNone] = useState(false), asks = !isAuto(r), made = asks && !none ? codeTime(code) : null, bad = !none && code && !made, before = made && made < Date.parse(r.criadaEm) - 60000, gone = r.empresa.situacao === "encerrada", ready = sum && (!asks || none || !!made);
  return (
    <Decide action={!asks ? "Conferir na Efí" : gone ? "Registrar que chegou" : sum ? `Pôr ${brl(came)} no saldo` : "Pôr no saldo"} done={gone ? "Registrado. Falta devolver o dinheiro para a empresa." : "Recarga confirmada. O saldo já está na empresa."} ready={ready} onRun={() => act("confirmTopUp", confirmTopUp, r.id, other ? came : undefined, made ? code : undefined)} onBack={onBack} onDone={close}
      after={gone ? ["A empresa já encerrou a conta: este valor não vira saldo.", "Um aviso fica em Recargas até você devolver o dinheiro."] : [sum && `A unidade ${r.unidade.nome} fica com ${brl(saldo + came)} de saldo.`, "A empresa recebe um aviso na hora.", other && "A empresa vê o valor pedido e o que chegou.", "Se foi engano, dá para corrigir em Saldos."]}>
      {!asks && <p>A Efí diz se este Pix chegou e quanto. Se ela ainda não recebeu, nada muda.</p>}
      {asks && <Segmented label="Quanto chegou" options={[{ id: "certo", name: "Chegou certo" }, { id: "outro", name: "Outro valor" }]} value={how} onChange={setHow} />}
      {!asks ? null : other ? <TextField label="Quanto chegou, em reais" inputMode="decimal" placeholder="0,00" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} state={wrong ? "error" : "idle"} error={wrong} hint={`A empresa pediu ${brl(r.valor)}.`} /> : <p>Você viu {brl(r.valor)} de {r.nome} no extrato do seu banco?</p>}
      {asks && <div className={styles.code}>
        {!none && <TextField label="Código do Pix" placeholder="E00000000..." autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => setCode(cleanCode(e.target.value))} state={bad ? "error" : made ? "ok" : "idle"} error="Este código não confere. Ele começa com E e tem 32 letras e números."
          hint={made ? `Data do Pix: ${dayOf(made.toISOString())}, ${hourOf(made.toISOString())}.` : "Abra o Pix no app do seu banco, copie o ID da transação e cole aqui."} />}
        <Checkbox checked={none} onChange={setNone}>Meu banco não mostra o código</Checkbox>
        {none && <p>Sem o código, o sistema não consegue avisar se este Pix já entrou em outra recarga. Confira com calma.</p>}
        {before && <Alert title="Este Pix é de antes do pedido"><p>Data do pedido: {dayOf(r.criadaEm)}, {hourOf(r.criadaEm)}. Veja se o Pix é mesmo desta recarga.</p></Alert>}
      </div>}
    </Decide>
  );
}
function TopUp({ r, onClose }) {
  const [step, setStep] = useState(""), unit = useAdmin(saldosNow).find((u) => u.id === r.unidade.id), saldo = unit?.saldo || 0, w = whenOf(r), done = topUpTab(r) === "conferidas", late = r.fase === "recusada" || r.fase === "vencida";
  const story = [r.conferidaEm && { id: "c", title: isAuto(r) ? "A Efí confirmou o Pix" : PHASE[r.fase], text: r.motivo, when: `${dayOf(r.conferidaEm)}, ${hourOf(r.conferidaEm)}` }, r.informadaEm && { id: "i", title: "A empresa avisou que pagou", when: `${dayOf(r.informadaEm)}, ${hourOf(r.informadaEm)}` }, { id: "p", title: `${r.por} pediu a recarga`, when: `${dayOf(r.criadaEm)}, ${hourOf(r.criadaEm)}` }].filter(Boolean);
  return (
    <Sheet title={step === "sim" ? "Confirmar recarga" : step === "nao" ? "Recusar recarga" : "Detalhes da recarga"} onClose={onClose}>{(close) => step === "sim" ? <Confirm r={r} saldo={saldo} onBack={() => setStep("")} close={close} />
      : step === "nao" ? <Decide ask="O que aconteceu?" reasons={REFUSE} action="Recusar recarga" done="Recarga recusada. A empresa foi avisada." after={["Nenhum valor entra no saldo.", "A empresa recebe um aviso com o motivo.", "Se o dinheiro aparecer depois, dá para confirmar aqui mesmo."]} onRun={({ text }) => act("refuseTopUp", refuseTopUp, r.id, text)} onBack={() => setStep("")} onDone={close} />
      : (
        <>
          <Person name={r.nome} text={unitText(r.unidade.nome)} />
          <Total label={w.text} value={topUpValue(r)} late={w.late} />
          {r.fase === "diferente" && <About items={[["Chegou outro valor", `A empresa pediu ${brl(r.valor)}, e chegaram ${brl(r.recebido)}.`]]} />}
          {r.fase === "conferencia" && <Band r={r} />}
          {(r.fase === "conferencia" || r.comprovante) && <Proof r={r} />}
          {r.fase === "conferencia" && <Alert title="Antes de aprovar"><p>Procure este valor no extrato do seu banco. O comprovante sozinho não garante que o dinheiro chegou.</p></Alert>}
          {(!done || late) && <Foot>
            <Button full variant={r.fase === "conferencia" ? "primary" : "secondary"} onClick={() => setStep("sim")}>{r.fase === "conferencia" ? "O dinheiro chegou" : isAuto(r) ? "Conferir na Efí" : "O dinheiro apareceu na conta"}</Button>
            {r.fase === "conferencia" && <Button full variant="secondary" onClick={() => setStep("nao")}>Não chegou</Button>}
          </Foot>}
          <Facts rows={[["Como entra", isAuto(r) ? "Automática: a Efí confirma sozinha" : r.fase === "conferencia" ? "Manual: espera a sua conferência" : "Manual: você confere"], ["CNPJ", r.empresa.cnpj], ["Código do Pix", r.recebido > 0 && !isAuto(r) && (r.codigoPix ? <span className={styles.codeText}>{r.codigoPix}</span> : "Confirmada sem o código")], ["Saldo da unidade agora", brl(saldo)], ["Reservado em missões", unit?.reservado > 0 && brl(unit.reservado)]]} />
          <Part title="O que já aconteceu"><Timeline items={story} /></Part>
        </>
      )}</Sheet>
  );
}
export default function AdminTopUps() {
  const every = useAdmin(recargasNow), f = useFilters({ tabs: TOPUP_TABS.map(([id]) => id), kinds: TOPUP_KINDS.map(([id]) => id), sides: ["manual", "efi"] }), { kind, query, side } = f, both = twoSides(every), all = useMemo(() => sideOf(every, side), [every, side]), tabs = topUpTabs(all), tab = tabs.some(([id]) => id === f.tab) ? f.tab : tabs[0][0], sheet = useExport();
  const here = useMemo(() => all.filter((r) => topUpTab(r) === tab), [all, tab]), list = useMemo(() => topUps(all, { tab, kind, query }), [all, tab, kind, query]), one = f.open && every.find((r) => r.id === f.open);
  const sum = total(tab === "conferidas" ? list.filter((r) => r.recebido) : list, topUpValue);
  return (
    <>
      <Head title="Recargas" text={both || !every.some(isAuto) ? "O pagamento manual espera você: abra o comprovante, confira no banco e aprove." : "A Efí confirma cada pagamento sozinha."} />
      <NoKey />
      <Odd only={["recarga-de-encerrada", "fatura-em-dobro", "fatura-a-mais"]} text="Este dinheiro entrou, mas não virou saldo nem fatura. Resolva com a empresa e marque aqui." className={styles.odd} />
      {both && <Origin all={every} side={side} onSide={f.turn} />}
      <Filters tabs={tabs} tab={tab} onTab={(t) => f.go(t)} kinds={topUpKinds(tab, here)} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={{ conferir: "recarga", esperando: "espera", conferidas: "feito" }[tab]} label={TEXT[tab]} value={sum} action={{ name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`recargas-${tab}-${today()}.csv`, () => topUpSheet(list)) }}>{tab === "conferidas" ? <><b>{plural(list.filter((r) => r.recebido).length, "recarga paga", "recargas pagas")}</b>, de {list.length.toLocaleString("pt-BR")} na lista</> : <><b>{plural(list.length, "recarga", "recargas")}</b> de {plural(new Set(list.map((r) => r.empresa.id)).size, "empresa", "empresas")}</>}</Sum>}
      <Problem problem={sheet.problem} />
      {list.length || query ? <List label="Lista de recargas" search="Buscar empresa" items={list} filters={f} tiles={tab === "conferir"} row={(r) => { const w = whenOf(r); return tab === "conferir" ? <ManualCard key={r.id} r={r} onOpen={() => f.show(r.id)} /> : <Row key={r.id} name={r.nome} text={unitText(r.unidade.nome)} flags={[originFlag(r, tab), tab === "conferidas" && r.fase !== "confirmada" && [PHASE[r.fase], r.fase === "recusada"]].filter(Boolean)} when={w.text} late={w.late} value={topUpValue(r)} onOpen={() => f.show(r.id)} />; }} />
        : here.length ? <Blank action={{ name: "Ver todas", onClick: () => f.go(tab) }}>Nenhuma recarga deste tipo.</Blank> : <Blank done={tab === "conferir"}>{NONE[tab]}</Blank>}
      {one && <TopUp key={one.id} r={one} onClose={() => f.show(null)} />}
    </>
  );
}
