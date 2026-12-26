"use client";
/** Folhas de Ganhos: antecipar, detalhes do Pix, contestar e anotar gasto. */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Counter from "@/components/atoms/Counter/Counter";
import { Empty, Row, Rows } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { quoteAdvance } from "@/lib/advance";
import { dayName, dayShort, role, shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { byNewest, isSending, pixCode } from "@/lib/worker";
import { choices } from "@/lib/config/listas";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { advance } from "@/services/missions";
import { contestEarning, exportStatement, removeCost, saveCost } from "@/services/money";
import { rulesNow, useRules } from "@/services/rules";
import { mask, pixName, untilText } from "./parts";
import styles from "./Sheets.module.css";

const HOLD = 700;
const BIG = 100000; // daqui em diante, o valor não cabe em uma linha no celular com a letra grande
const sum = (items) => items.reduce((t, i) => t + i.pay, 0);

export function AdvanceSheet({ items, pix, next, back = "Voltar para Ganhos", onKey, onClose }) {
  const [list] = useState(() => items.filter((i) => i.pay > 0)); // quem já escolheu não vê a lista mudar no meio. Sem valor, não há o que antecipar
  const [off, setOff] = useState([]);
  const [sent, setSent] = useState(null);
  const rules = useRules();
  const [terms, setTerms] = useState(rules.values); // as que a pessoa está lendo: só mudam à vista dela
  const { run, problem } = useAction();
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const going = useRef(null); // enviando: a lista fica parada até o gesto terminar
  // Se um valor for retido com a folha aberta, ele sai da escolha.
  const free = going.current || list.filter((i) => items.some((x) => x.key === i.key));
  const chosen = free.filter((i) => !off.includes(i.key));
  const { total, pct, fee, net, until } = quoteAdvance(chosen, terms, today());
  const send = async () => {
    going.current = free;
    let made;
    if (!(await run(async () => { made = await act("advance", advance, chosen, { fee, until }); }))) { going.current = null; setTerms(rulesNow().values); return false; }
    timer.current = setTimeout(() => setSent(made), HOLD);
  };
  const lack = !pix ? "Cadastre a sua chave Pix para antecipar." : !free.length ? "Nenhum valor confirmado para antecipar agora." : !chosen.length ? "Escolha pelo menos uma missão." : net <= 0 ? `O valor escolhido não cobre o custo de ${brl(fee)}.` : "";

  if (sent) return (
    <Sheet title="Pedido feito" onClose={onClose}>
      {(close) => (
        <div className={styles.sent}>
          <BrandMark state="join" />
          <p className={`${styles.value} ${sum(sent.items) >= BIG ? styles.long : ""}`}>{brl(sum(sent.items) - sent.fee)}</p>
          <p>Cai até {untilText(sent.until)}, na chave {pix}. Avisamos quando sair. O Pix de {shortDate(next)} fica sem este valor.</p>
          {!LIVE && <p className={styles.note}>Demonstração: nenhum Pix foi enviado.</p>}
          <Button full onClick={close}>{back}</Button>
        </div>
      )}
    </Sheet>
  );
  return (
    <Sheet title="Antecipar" onClose={onClose}>
      <p>Receba antes as missões que a loja já confirmou, sem esperar o Pix de {shortDate(next)}.</p>
      <div className={styles.pick}>
        {free.map((i) => (
          <Checkbox key={i.key} checked={!off.includes(i.key)} onChange={(on) => setOff(on ? off.filter((k) => k !== i.key) : [...off, i.key])}>
            <span className={styles.line}><span><strong>{role(i.role).name}</strong><br />{i.place}, {dayShort(i.date)}{i.note && <><br />{i.note}</>}</span><b>{brl(i.pay)}</b></span>
          </Checkbox>
        ))}
      </div>
      <dl className={styles.sum}>
        <div><dt>Escolhido</dt><dd><Counter value={total} duration={400} /></dd></div>
        <div><dt>Custo{pct > 0 && ` (${pct.toLocaleString("pt-BR")}%)`}</dt><dd>{brl(fee)}</dd></div>
        <div><dt>Cai até</dt><dd>{untilText(until)}</dd></div>
        <div><dt>Você recebe</dt><dd><Counter value={Math.max(0, net)} duration={400} /></dd></div>
      </dl>
      <p className={styles.key}><span>Chave Pix<strong>{pix || "Nenhuma cadastrada"}</strong></span><button type="button" onClick={onKey}>{pix ? "Trocar" : "Cadastrar"}</button></p>
      <div className={styles.foot}>
        <Problem problem={problem} />
        {lack ? <p className={styles.note}>{lack}</p> : <SlideToReserve net label="Arraste para antecipar" doneLabel="Pedido feito" onComplete={send} />}
        {!LIVE && <p className={styles.note}>Demonstração: nenhum Pix será enviado.</p>}
      </div>
    </Sheet>
  );
}

export function ReceiptSheet({ pix, account, onContest, onClose }) {
  const { run, status, problem } = useAction();
  const sending = isSending(pix);
  const save = () => run(() => act("exportStatement", exportStatement, `pix-${pix.date}`, [pix]));
  return (
    <Sheet title={pixName(pix)} onClose={onClose}>
      <div className={styles.head}>
        <p>{dayName(pix.date)}</p>
        <p className={`${styles.value} ${pix.total >= BIG ? styles.long : ""}`}>{brl(pix.total)}</p>
        <BrandMark state={sending ? "loading" : "join"} />
      </div>
      {sending && <p role="status">Aguardando a nossa equipe enviar{pix.until ? `, até ${untilText(pix.until)}` : ""}. Se ele voltar, o valor vai para o próximo Pix e você recebe um aviso.</p>}
      <Rows>{pix.items.map((i, n) => <Row key={n} title={role(i.role).name} text={[i.place, dayShort(i.date), i.note].filter(Boolean).join(". ")}>{brl(i.pay)}</Row>)}</Rows>
      <dl className={styles.sum}>
        <div><dt>{pix.credito ? "Crédito" : "Missões"}</dt><dd>{brl(sum(pix.items))}</dd></div>
        <div><dt>{pix.early && !pix.credito ? `Custo de antecipar${pix.pct ? ` (${pix.pct.toLocaleString("pt-BR")}%)` : ""}` : "Taxa"}</dt><dd>{brl(pix.fee)}</dd></div>
        <div><dt>{sending ? "Você vai receber" : pix.early && !pix.credito ? "Valor antecipado" : "Você recebeu"}</dt><dd>{brl(pix.total)}</dd></div>
      </dl>
      <p className={styles.key}><span>{pix.chave ? `${sending ? "Indo" : "Enviado"} para a chave` : "Sua chave Pix hoje"}<strong>{pix.chave ? mask(pix.chave) : account || "Nenhuma cadastrada"}</strong></span></p>
      {pixCode(pix) && <p className={styles.key}><span>{pixCode(pix)[0]}<strong>{pixCode(pix)[1]}</strong></span></p>}
      <Problem problem={problem} onRetry={save} />
      <Button full variant="secondary" status={status} onClick={save}>Baixar em planilha</Button>
      {onContest && !pix.credito && <Button full variant="quiet" onClick={onContest}>Contestar um valor</Button>}
      {!LIVE && <p className={styles.note}>Dados de exemplo, sem valor de comprovante bancário.</p>}
    </Sheet>
  );
}

const FEW = 6;
const same = (a, b) => (a.mission && b.mission ? a.mission === b.mission : a.date === b.date && a.role === b.role && a.place === b.place);
/** pixes limita a escolha a um Pix quando a pessoa vem dos detalhes dele. asked: contestações já feitas; a que está em análise não se repete. */
export function ContestSheet({ pixes, asked, onClose }) {
  const { motivos: { ganho }, limites } = useConfig();
  const open = asked.filter((c) => (c.situacao || "analise") === "analise");
  const all0 = pixes.flatMap((p) => p.items.map((i, n) => ({ ...i, id: `${p.id}-${n}`, pix: p.id }))).filter((i) => !i.credito).sort(byNewest);
  const [works] = useState(() => all0.filter((i) => !open.some((c) => c.pix === i.pix && same(c.item, i))));
  const { run, status, problem } = useAction();
  const [all, setAll] = useState(false);
  const [pick, setPick] = useState(works.length === 1 ? works[0].id : null);
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const ready = pick && reason;
  const send = async (close) => {
    if (!ready) return notify("Escolha a missão e o motivo.");
    const { id, pix, ...item } = works.find((i) => i.id === pick);
    if (!(await run(() => act("contestEarning", contestEarning, { pix, item, motivo: reason, texto: text.trim() })))) return;
    notify("Contestação registrada.");
    close();
  };
  if (!works.length) return <Sheet title="Contestar um valor" onClose={onClose}><Empty>{all0.length ? "Você já contestou tudo daqui. A resposta aparece em Contestações, no Extrato." : "Ainda não há valor pago para contestar."}</Empty></Sheet>;
  return (
    <Sheet title="Contestar um valor" onClose={onClose}>
      {(close) => (
        <>
          <fieldset className={styles.choose}>
            <legend>Qual missão?</legend>
            {(all ? works : works.slice(0, FEW)).map((i) => (
              <label key={i.id}><input type="radio" name="missao" className="sr-only" checked={pick === i.id} onChange={() => setPick(i.id)} />
                <span className={styles.line}><span><strong>{role(i.role).name}</strong><br />{i.place}, {dayShort(i.date)}</span><b>{brl(i.pay)}</b></span></label>
            ))}
            {!all && works.length > FEW && <button type="button" onClick={() => setAll(true)}>Ver todas ({works.length})</button>}
          </fieldset>
          <div className={styles.field}><h3>O que aconteceu?</h3><Chips label="Motivo" options={ganho} value={reason} onChange={setReason} /></div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={4} maxLength={limites.contestacaoDoGanho} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div className={styles.foot}>
            <Problem problem={problem} onRetry={() => send(close)} />
            <Button full status={status} aria-disabled={!ready} onClick={() => send(close)}>Enviar</Button>
            {!LIVE && <p className={styles.note}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>}
          </div>
        </>
      )}
    </Sheet>
  );
}

const OLDEST = "2000-01-01";
const number = (s) => Number(s.trim().replace(/^R\$\s*/, "").replace(/\.(?=\d{3})/g, "").replace(",", "."));
export function CostSheet({ gasto, tipo, onClose }) {
  const { gastos } = useConfig().opcoes;
  const [kind, setKind] = useState(gasto?.tipo || tipo || gastos[0][0]);
  const [value, setValue] = useState(gasto ? gasto.valor.toFixed(2).replace(".", ",") : "");
  const [day, setDay] = useState(gasto?.data || today());
  const [note, setNote] = useState(gasto?.nota || "");
  const [tried, setTried] = useState(false);
  const amount = number(value);
  const okValue = amount > 0 && amount < 100000;
  const okDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= OLDEST && day <= today();
  const { run, status, problem } = useAction();
  const drop = useAction();
  const save = async (close) => {
    setTried(true);
    if (!okValue || !okDay) return;
    if (!(await run(() => act("saveCost", saveCost, { id: gasto?.id, tipo: kind, valor: Math.round(amount * 100) / 100, data: day, nota: note.trim() })))) return;
    notify("Gasto salvo.");
    close();
  };
  const remove = async (close) => {
    if (!(await drop.run(() => act("removeCost", removeCost, gasto.id)))) return;
    notify("Gasto apagado.");
    close();
  };
  return (
    <Sheet title={gasto ? "Editar gasto" : "Anotar gasto"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); drop.clear(); save(close); }}>
          <TextField label="Valor" inputMode="decimal" placeholder="0,00" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} state={okValue ? "ok" : tried ? "error" : "idle"} error="Escreva um valor, como 8,50." />
          <div className={styles.field}><h3>Com o quê?</h3><Chips label="Tipo de gasto" options={choices(gastos, gasto?.tipo)} value={kind} onChange={setKind} /></div>
          <TextField label="Quando" type="date" min={OLDEST} max={today()} value={day} onChange={(e) => setDay(e.target.value)} state={okDay ? "idle" : "error"} error="Escolha hoje ou um dia que já passou." />
          <TextField label="Descrição, se quiser" maxLength={40} value={note} onChange={(e) => setNote(e.target.value)} hint="Por exemplo: ônibus de ida e volta." />
          <Problem problem={problem || drop.problem} onRetry={() => (problem ? save(close) : remove(close))} />
          <Button full type="submit" status={status}>Salvar</Button>
          {gasto && <Button full variant="quiet" status={drop.status} onClick={() => remove(close)}>Apagar gasto</Button>}
        </form>
      )}
    </Sheet>
  );
}
