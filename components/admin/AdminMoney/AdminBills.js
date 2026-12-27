"use client";
/** Faturas: quem deve, há quantos dias, a nota fiscal e o bloqueio de quem não paga. */
import { dot } from "@/lib/admin/queues";
import { useMemo, useState } from "react";
import { About, Alert, Blank, Decide, Facts, Filters, Foot, Head, List, Names, Part, Person, Row, Soft, Sum, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAdmin from "@/hooks/useAdmin";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import { BILL_TABS, billSheet, billTab, bills, dayOf, lateDays, total } from "@/lib/admin/money";
import { plural } from "@/lib/company";
import { dayShort, today } from "@/lib/missions";
import { BLOCK_DAYS } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { reasonsNow } from "@/services/admin/conteudos";
import { blockCompany, blocksNow, confirmBill, faturasNow, refuseBill, setInvoice } from "@/services/admin/dinheiro";
import { useRules } from "@/services/rules";

const NONE = { vencidas: "Nenhuma fatura vencida.", abertas: "Nenhuma fatura em aberto. Quem usa saldo não recebe fatura.", pagas: "As faturas pagas ficam aqui." }, SAY = { vencidas: "Total vencido", abertas: "Total a receber", pagas: "Total recebido" };
const REFUSE = [["extrato", "Não achamos o Pix no extrato"], ["valor", "O valor que chegou é diferente da fatura"]];
const FREE = [["pagou", "Pagou, e o dinheiro foi conferido"], ["acordo", "Combinou o pagamento com a equipe"], ["engano", "O bloqueio foi um engano"]];
const lateText = (f) => { const n = lateDays(f, today()); return n ? `Venceu há ${plural(n, "dia", "dias")}` : "Vence hoje"; };
const whenOf = (f) => (f.state === "paga" ? `Paga ${dayOf(f.pagaEm)}` : f.state === "vencida" ? lateText(f) : `Vence ${dayShort(f.vencimento).toLowerCase()}`);
/** Por dívida, o bloqueio vem sozinho depois do prazo; o da equipe vale até a equipe tirar. */
const blockOf = (f, blocks) => blocks[f.empresa.id] || (f.state === "vencida" && lateDays(f, today()) > BLOCK_DAYS ? { bloqueada: true, origem: "divida" } : { bloqueada: false });

function Bill({ f, others, block, onOpen, onClose }) {
  const [step, setStep] = useState(""), [note, setNote] = useState(f.notaFiscal), back = () => setStep("");
  const titles = { bloquear: "Bloquear empresa", liberar: "Liberar empresa", nota: "Nota fiscal", chegou: "Confirmar pagamento", nao: "Pagamento não chegou" };
  return (
    <Sheet title={titles[step] || "Detalhes da fatura"} onClose={onClose}>{(close) => step === "nota" ? (
      <Decide action="Guardar" done="Nota fiscal guardada." ready={!!note.trim() && note.trim() !== f.notaFiscal} onRun={() => act("setInvoice", setInvoice, f.id, note)} onBack={back} onDone={close} after={["A empresa vê o número nesta fatura.", "Dá para trocar depois, se precisar."]}>
        <TextField label="Número da nota fiscal" inputMode="numeric" autoComplete="off" maxLength={40} value={note} onChange={(e) => setNote(e.target.value)} />
      </Decide>
    ) : step === "chegou" ? (
      <Decide action="Marcar como paga" done="Fatura paga. A empresa foi avisada." ready onRun={() => act("confirmBill", confirmBill, f.id)} onBack={back} onDone={close} after={[`Confira se chegaram ${brl(f.left)} no extrato do seu banco.`, "A empresa recebe um aviso na hora.", "Não dá para desfazer."]} />
    ) : step === "nao" ? (
      <Decide ask="O que aconteceu?" reasons={REFUSE} action="Avisar a empresa" done="A empresa foi avisada." after={["A fatura continua em aberto.", "A empresa lê o motivo e pode avisar de novo."]} onRun={({ text }) => act("refuseBill", refuseBill, f.id, text)} onBack={back} onDone={close} />
    ) : step ? (
      <Decide key={step} reasons={step === "bloquear" ? reasonsNow("motivosDaEquipe.bloquearEmpresa") : FREE} action={titles[step]} done={step === "bloquear" ? "Empresa bloqueada. Ela foi avisada." : "Empresa liberada. Ela já pode publicar."} onRun={({ text }) => act("blockCompany", blockCompany, f.empresa, step === "bloquear", text)} onBack={back} onDone={close}
        after={step === "bloquear" ? ["A empresa não publica missão nova e lê o motivo.", "As missões já publicadas, os check-ins e os pagamentos continuam.", "Só a equipe tira este bloqueio. Pagar a fatura não basta."] : ["A empresa volta a publicar na hora.", "A fatura continua em aberto até ser paga.", "O motivo fica só no registro da equipe."]} />
    ) : (
      <>
        <Person name={f.nome} text={f.name} />
        <Total label={whenOf(f)} value={f.state === "paga" ? f.total : f.left} late={f.state === "vencida"} />
        {block.bloqueada ? <About items={[["Empresa bloqueada", block.origem === "divida" ? `A fatura passou de ${plural(BLOCK_DAYS, "dia", "dias")} de atraso. Pagando, ela volta sozinha.` : `${dot(block.motivo)} Só a equipe tira este bloqueio.`]]} /> : f.state === "vencida" && <About items={[["Ainda pode publicar", `Com mais de ${plural(BLOCK_DAYS, "dia", "dias")} de atraso, a empresa é bloqueada sozinha.`]]} />}
        {f.state !== "paga" && f.informadaEm && <Alert title="A empresa avisou que pagou"><p>{f.informadaPor} avisou {dayOf(f.informadaEm).toLowerCase()}. Procure {brl(f.left)} no extrato do seu banco antes de confirmar.</p></Alert>}
        <Foot>
          {f.state !== "paga" && <Button full variant={f.informadaEm ? "primary" : "secondary"} onClick={() => setStep("chegou")}>O dinheiro chegou</Button>}
          {f.state !== "paga" && f.informadaEm && <Button full variant="secondary" onClick={() => setStep("nao")}>Não chegou</Button>}
          {f.state !== "aberta" && <Button full variant={f.state === "paga" && !f.notaFiscal ? "primary" : "secondary"} onClick={() => setStep("nota")}>{f.notaFiscal ? "Trocar número da nota" : "Anotar nota fiscal"}</Button>}
          {f.state === "vencida" && (!block.bloqueada || block.origem === "divida") && <Button full variant="secondary" onClick={() => setStep("bloquear")}>{block.bloqueada ? "Manter bloqueada mesmo se pagar" : "Bloquear empresa agora"}</Button>}
          {block.bloqueada && <Button full variant="secondary" onClick={() => setStep("liberar")}>Liberar empresa</Button>}
        </Foot>
        <Facts rows={[["CNPJ", f.empresa.cnpj], ["Vencimento", dayShort(f.vencimento)], ["Total da fatura", brl(f.total)], ["Falta pagar", f.left > 0 && brl(f.left)], ["Nota fiscal", f.notaFiscal || "Sem número"]]} />
        <Part title="Outras faturas desta empresa">{others.length ? <Names items={others.slice(0, 6).map((o) => ({ id: o.id, name: o.name, text: whenOf(o), value: o.total, onOpen: () => onOpen(o.id) }))} /> : <Soft>Esta é a única.</Soft>}{others.length > 6 && <Soft>As 6 primeiras, de {others.length}.</Soft>}</Part>
      </>
    )}</Sheet>
  );
}
export default function AdminBills() {
  useRules(); // o prazo do bloqueio muda junto com a regra
  const all = useAdmin(faturasNow), blocks = useAdmin(blocksNow), f = useFilters({ tabs: BILL_TABS.map(([id]) => id) }), { tab, query } = f, sheet = useExport();
  const list = useMemo(() => bills(all, { tab, query }), [all, tab, query]), one = f.open && all.find((x) => x.id === f.open);
  return (
    <>
      <Head title="Faturas" text="Para as empresas que pagam depois, uma vez por mês. Confira no banco e confirme o pagamento." />
      <Filters tabs={BILL_TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum art={tab === "pagas" ? "feito" : "fatura"} label={SAY[tab]} value={total(list, (x) => (tab === "pagas" ? x.total : x.left))} action={{ name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`faturas-${tab}-${today()}.csv`, () => billSheet(list)) }}><b>{plural(list.length, "fatura", "faturas")}</b> de {plural(new Set(list.map((x) => x.empresa.id)).size, "empresa", "empresas")}</Sum>}
      <Problem problem={sheet.problem} />
      {list.length || query ? <List label="Lista de faturas" search="Buscar empresa" items={list} filters={f} row={(x) => { const b = blockOf(x, blocks); return <Row key={x.id} name={x.nome} text={x.name} flags={[x.state !== "paga" && x.informadaEm && ["Avisou que pagou"], b.bloqueada && ["Empresa bloqueada", true], x.state === "paga" && !x.notaFiscal && ["Sem nota fiscal", false]].filter(Boolean)} when={whenOf(x)} late={x.state === "vencida"} value={tab === "pagas" ? x.total : x.left} onOpen={() => f.show(x.id)} />; }} />
        : <Blank done={tab === "vencidas"}>{NONE[tab]}</Blank>}
      {one && <Bill key={one.id} f={one} block={blockOf(one, blocks)} others={all.filter((x) => x.empresa.id === one.empresa.id && x.id !== one.id)} onOpen={f.show} onClose={() => f.show(null)} />}
    </>
  );
}
