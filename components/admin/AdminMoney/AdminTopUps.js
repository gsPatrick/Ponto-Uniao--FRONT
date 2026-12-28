"use client";
/** Recargas: a empresa disse que pagou; o admin confere no banco e confirma. Só então vira saldo. */
import { useEffect, useMemo, useState } from "react";
import { About, Alert, Blank, Decide, Facts, Filters, Foot, Head, List, Part, Person, Row, Sum, Timeline, Total } from "@/components/admin/Kit";
import { BigFile } from "@/components/admin/AdminPeople/RealFile";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import useAdmin from "@/hooks/useAdmin";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import { LIVE } from "@/lib/api";
import { PHASE, TOPUP_KINDS, TOPUP_TABS, dayOf, hourOf, topUpSheet, topUpTab, topUpValue, topUps, total } from "@/lib/admin/money";
import { reais } from "@/lib/admin/pix";
import { cleanCode, codeTime } from "@/lib/admin/pixCode";
import { unitText, until, waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { today } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { confirmTopUp, recargasNow, refuseTopUp, saldosNow, seeProof } from "@/services/admin/dinheiro";
import Odd from "@/components/admin/AdminEfi/Odd";
import NoKey from "./NoKey";
import styles from "./Money.module.css";

const TEXT = { conferir: "Total que as empresas dizem ter pago", esperando: "Total pedido, ainda sem pagamento", conferidas: "Total que chegou" };
const NONE = { conferir: "Nenhuma recarga para conferir. Quando uma empresa avisar que pagou, aparece aqui.", esperando: "Nenhuma recarga esperando pagamento.", conferidas: "As recargas que você conferir ficam aqui." };
const REFUSE = [["extrato", "Não achamos o Pix no extrato"], ["ilegivel", "O comprovante não dá para ler"], ["outra", "O comprovante é de outro pagamento"]];
const whenOf = (r) => { if (r.fase === "conferencia") return waitOf(r); if (r.fase === "aguardando") return { text: until(r.venceEm).replace(/^./, (c) => c.toUpperCase()), late: false }; return { text: `${{ vencida: "Venceu", cancelada: "Cancelada" }[r.fase] || "Conferida"} ${dayOf(r.conferidaEm || r.venceEm)}`, late: false }; };

/** O comprovante de verdade: abre na hora, e a moldura fica para abrir de novo. */
function RealProof({ r, file }) {
  const [big, setBig] = useState(true), [url, setUrl] = useState("");
  useEffect(() => { const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  return (
    <>
      <figure className={styles.proof}><Icon name="doc" size={34} /><figcaption><strong>Comprovante enviado</strong><span>{[r.informadaEm && `${dayOf(r.informadaEm)}, ${hourOf(r.informadaEm)}`, r.nome].filter(Boolean).join(". ")}</span></figcaption></figure>
      <Button full variant="secondary" onClick={() => setBig(true)}>Ver comprovante</Button>
      {big && url && <BigFile file={file} url={url} name="Comprovante" onClose={() => setBig(false)} />}
    </>
  );
}
/** O arquivo que a empresa mandou. Na demonstração, um exemplo; abrir fica registrado. */
function Proof({ r }) {
  const [open, setOpen] = useState(false), { run, status, problem } = useAction();
  const see = () => run(async () => setOpen((await act("seeProof", seeProof, r.id)) || true));
  if (!r.comprovante) return <About items={[["Sem comprovante", "A empresa só avisou que pagou. Procure o valor no extrato do seu banco."]]} />;
  if (LIVE && open) return <RealProof r={r} file={open} />;
  return open ? <figure className={styles.proof}><Icon name="doc" size={34} /><figcaption><strong>Comprovante de exemplo</strong><span>{brl(r.valor)}, {dayOf(r.informadaEm)}, {hourOf(r.informadaEm)}</span><span>Pago por {r.nome}</span></figcaption></figure>
    : <><Button full variant="secondary" status={status} onClick={see}>Ver comprovante</Button><Problem problem={problem} onRetry={see} /></>;
}
function Confirm({ r, saldo, onBack, close }) {
  const [how, setHow] = useState("certo"), [value, setValue] = useState(""), other = how === "outro", came = other ? reais(value) : r.valor, wrong = other && value && !(came > 0) ? "Escreva um valor, como 180,50." : other && came === r.valor ? "É o valor pedido. Escolha Chegou certo." : "", sum = !wrong && came > 0;
  const [code, setCode] = useState(""), [none, setNone] = useState(false), asks = r.modo !== "automatico", made = asks && !none ? codeTime(code) : null, bad = !none && code && !made, before = made && made < Date.parse(r.criadaEm) - 60000, gone = r.empresa.situacao === "encerrada", ready = sum && (!asks || none || !!made);
  return (
    <Decide action={gone ? "Registrar que chegou" : sum ? `Pôr ${brl(came)} no saldo` : "Pôr no saldo"} done={gone ? "Registrado. Falta devolver o dinheiro para a empresa." : "Recarga confirmada. O saldo já está na empresa."} ready={ready} onRun={() => act("confirmTopUp", confirmTopUp, r.id, other ? came : undefined, made ? code : undefined)} onBack={onBack} onDone={close}
      after={gone ? ["A empresa já encerrou a conta: este valor não vira saldo.", "Um aviso fica em Recargas até você devolver o dinheiro."] : [sum && `A unidade ${r.unidade.nome} fica com ${brl(saldo + came)} de saldo.`, "A empresa recebe um aviso na hora.", other && "A empresa vê o valor pedido e o que chegou.", "Se foi engano, dá para corrigir em Saldos."]}>
      <Segmented label="Quanto chegou" options={[{ id: "certo", name: "Chegou certo" }, { id: "outro", name: "Outro valor" }]} value={how} onChange={setHow} />
      {other ? <TextField label="Quanto chegou, em reais" inputMode="decimal" placeholder="0,00" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} state={wrong ? "error" : "idle"} error={wrong} hint={`A empresa pediu ${brl(r.valor)}.`} /> : <p>Você viu {brl(r.valor)} de {r.nome} no extrato do seu banco?</p>}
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
  const story = [r.conferidaEm && { id: "c", title: PHASE[r.fase], text: r.motivo, when: `${dayOf(r.conferidaEm)}, ${hourOf(r.conferidaEm)}` }, r.informadaEm && { id: "i", title: "A empresa avisou que pagou", when: `${dayOf(r.informadaEm)}, ${hourOf(r.informadaEm)}` }, { id: "p", title: `${r.por} pediu a recarga`, when: `${dayOf(r.criadaEm)}, ${hourOf(r.criadaEm)}` }].filter(Boolean);
  return (
    <Sheet title={step === "sim" ? "Confirmar recarga" : step === "nao" ? "Recusar recarga" : "Detalhes da recarga"} onClose={onClose}>{(close) => step === "sim" ? <Confirm r={r} saldo={saldo} onBack={() => setStep("")} close={close} />
      : step === "nao" ? <Decide ask="O que aconteceu?" reasons={REFUSE} action="Recusar recarga" done="Recarga recusada. A empresa foi avisada." after={["Nenhum valor entra no saldo.", "A empresa recebe um aviso com o motivo.", "Se o dinheiro aparecer depois, dá para confirmar aqui mesmo."]} onRun={({ text }) => act("refuseTopUp", refuseTopUp, r.id, text)} onBack={() => setStep("")} onDone={close} />
      : (
        <>
          <Person name={r.nome} text={unitText(r.unidade.nome)} />
          <Total label={w.text} value={topUpValue(r)} late={w.late} />
          {r.fase === "diferente" && <About items={[["Chegou outro valor", `A empresa pediu ${brl(r.valor)}, e chegaram ${brl(r.recebido)}.`]]} />}
          {r.fase === "conferencia" && <Alert title="Antes de confirmar"><p>Procure este valor no extrato do seu banco. O comprovante sozinho não garante que o dinheiro chegou.</p></Alert>}
          {(r.fase === "conferencia" || (done && r.comprovante)) && <Proof r={r} />}
          {(!done || late) && <Foot>
            <Button full variant={r.fase === "conferencia" ? "primary" : "secondary"} onClick={() => setStep("sim")}>{r.fase === "conferencia" ? "O dinheiro chegou" : "O dinheiro apareceu na conta"}</Button>
            {r.fase === "conferencia" && <Button full variant="secondary" onClick={() => setStep("nao")}>Não chegou</Button>}
          </Foot>}
          <Facts rows={[["CNPJ", r.empresa.cnpj], ["Código do Pix", r.recebido > 0 && r.modo !== "automatico" && (r.codigoPix ? <span className={styles.codeText}>{r.codigoPix}</span> : "Confirmada sem o código")], ["Saldo da unidade agora", brl(saldo)], ["Reservado em missões", unit?.reservado > 0 && brl(unit.reservado)]]} />
          <Part title="O que já aconteceu"><Timeline items={story} /></Part>
        </>
      )}</Sheet>
  );
}
export default function AdminTopUps() {
  const all = useAdmin(recargasNow), f = useFilters({ tabs: TOPUP_TABS.map(([id]) => id), kinds: TOPUP_KINDS.map(([id]) => id) }), { tab, kind, query } = f, sheet = useExport();
  const here = useMemo(() => all.filter((r) => topUpTab(r) === tab), [all, tab]), list = useMemo(() => topUps(all, { tab, kind, query }), [all, tab, kind, query]), one = f.open && all.find((r) => r.id === f.open);
  const sum = total(tab === "conferidas" ? list.filter((r) => r.recebido) : list, topUpValue);
  return (
    <>
      <Head title="Recargas" text="A empresa paga na sua conta e avisa. Confira no banco e confirme: o saldo entra na hora." />
      <NoKey />
      <Odd only={["recarga-de-encerrada", "fatura-em-dobro", "fatura-a-mais"]} text="Este dinheiro entrou, mas não virou saldo nem fatura. Resolva com a empresa e marque aqui." className={styles.odd} />
      <Filters tabs={TOPUP_TABS} tab={tab} onTab={(t) => f.go(t)} kinds={tab === "conferidas" ? TOPUP_KINDS.map(([id, name, test]) => [id, name, here.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={{ conferir: "recarga", esperando: "espera", conferidas: "feito" }[tab]} label={TEXT[tab]} value={sum} action={{ name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`recargas-${tab}-${today()}.csv`, () => topUpSheet(list)) }}>{tab === "conferidas" ? <><b>{plural(list.filter((r) => r.recebido).length, "recarga paga", "recargas pagas")}</b>, de {list.length.toLocaleString("pt-BR")} na lista</> : <><b>{plural(list.length, "recarga", "recargas")}</b> de {plural(new Set(list.map((r) => r.empresa.id)).size, "empresa", "empresas")}</>}</Sum>}
      <Problem problem={sheet.problem} />
      {list.length || query ? <List label="Lista de recargas" search="Buscar empresa" items={list} filters={f} row={(r) => { const w = whenOf(r); return <Row key={r.id} name={r.nome} text={unitText(r.unidade.nome)} flags={tab === "conferir" ? (r.comprovante ? [] : [["Sem comprovante", false]]) : tab === "conferidas" && r.fase !== "confirmada" ? [[PHASE[r.fase], r.fase === "recusada"]] : []} when={w.text} late={w.late} value={topUpValue(r)} onOpen={() => f.show(r.id)} />; }} />
        : here.length ? <Blank action={{ name: "Ver todas", onClick: () => f.go(tab) }}>Nenhuma recarga deste tipo.</Blank> : <Blank done={tab === "conferir"}>{NONE[tab]}</Blank>}
      {one && <TopUp key={one.id} r={one} onClose={() => f.show(null)} />}
    </>
  );
}
