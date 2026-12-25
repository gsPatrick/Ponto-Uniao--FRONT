"use client";
/** Saldo: quanto há em cada unidade, adicionar mais e o extrato de tudo o que entrou e saiu. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import { Empty } from "@/components/app/Page/Page";
import Faq from "@/components/company/CompanyBills/Faq";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import Paged from "@/components/molecules/Paged/Paged";
import { Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import look from "@/components/worker/WorkerEarnings/Extract.module.css";
import Problem from "@/components/app/Problem/Problem";
import useExport from "@/hooks/useExport";
import { KINDS, balances, fit, moveName, moveSheet, stamp, unitName } from "@/lib/bills";
import { ALL, can, plural, prepaid, unitsOf } from "@/lib/company";
import { brl } from "@/lib/themes";
import Balances from "./Balances";
import Waiting from "./Waiting";
import TopUpSheet from "./TopUpSheet";
import styles from "./CompanyWallet.module.css";

const PAGE = 8;
const ICON = { recarga: "plus", missao: "minus", estorno: "turn", devolucao: "minus" };
const FAQ = [
  ["Quando o saldo é usado?", "Ao publicar. O valor de todas as vagas sai do saldo da unidade."],
  ["E se a vaga ficar vazia?", "Quando a missão termina, o valor dela volta para a unidade."],
  ["E se o saldo não der?", "A missão não é publicada. Adicione o que falta ou publique com menos vagas."],
  ["Uma unidade usa o saldo da outra?", "Não. Cada uma tem o próprio saldo."],
];

/** Tudo o que entrou e saiu, do mais novo ao mais antigo. */
function Moves({ moves, units }) {
  const [unit, setUnit] = useState(ALL);
  const [kind, setKind] = useState(ALL);
  const name = unitName(units);
  const places = [...new Set([...units.map((u) => u.id), ...moves.map((v) => v.unit)])].map((id) => [id, name(id)]);
  const shown = moves.filter((v) => (unit === ALL || v.unit === unit) && (kind === ALL || v.kind === kind));
  const out = useExport();
  const save = () => out.save("ponto-uniao-saldo.csv", () => moveSheet(shown, units));
  // Devolução só existe em empresa que pediu para encerrar.
  const kinds = KINDS.filter(([id]) => id !== "devolucao" || moves.some((v) => v.kind === id));
  return (
    <section className={look.main}>
      <div className={bills.bar}><h2>Extrato</h2>{shown.length > 0 && <button type="button" onClick={save}><Icon name="download" />Planilha</button>}</div>
      <Problem problem={out.problem} onRetry={save} />
      {moves.length > 0 && <div className={bills.selects}>
        <Select label="Tipo" options={[[ALL, "Todos os movimentos"], ...kinds]} value={kind} onChange={setKind} />
        {places.length > 1 && <Select label="Unidade" options={[[ALL, "Todas as unidades"], ...places]} value={unit} onChange={setUnit} />}
      </div>}
      {shown.length ? (
        <Paged items={shown} size={PAGE} label="Páginas do extrato" reset={`${unit}${kind}`}>{(slice, page) => (
          <List key={page} className={bills.moves}>{slice.map((v) => (
            <li key={v.id}><div>
              <span className={part.art}><Icon name={ICON[v.kind]} size={24} /></span>
              <span className={part.name}><strong>{moveName(v)}</strong><span>{name(v.unit)}. {stamp(v.at)}. {v.by || "Automático"}</span></span>
              <b className={v.value > 0 ? styles.plus : ""}>{v.value > 0 ? "+ " : "- "}{brl(Math.abs(v.value))}</b>
            </div></li>
          ))}</List>
        )}</Paged>
      ) : <Empty action={moves.length > 0 && <button type="button" className={look.link} onClick={() => { setUnit(ALL); setKind(ALL); }}>Ver tudo</button>}>{moves.length ? "Nada encontrado com esses filtros." : "Nenhum movimento ainda. A primeira recarga aparece aqui."}</Empty>}
    </section>
  );
}

export default function CompanyWallet({ company, settings }) {
  const [add, setAdd] = useState(null); // { unit } nova recarga; { made } continua uma que espera pagamento
  const closing = !!settings.encerramentoPedidoEm;
  const pre = prepaid(settings) && !closing;
  const own = unitsOf(settings);
  const whole = own.length === settings.unidades.length;
  const rows = balances(company, own, whole);
  const total = rows.reduce((t, r) => t + r.value, 0);
  const live = rows.filter((r) => !r.gone);
  const empty = live.filter((r) => r.value <= 0);
  const moves = (company.moves || []).filter((v) => whole || own.some((u) => u.id === v.unit));
  const waits = closing ? [] : (company.recargas || []).filter((r) => own.some((u) => u.id === r.unit));
  return (
    <>
      <div className={`${bills.top} ${bills.fresh}`}>
        <section className={bills.hero}>
          <div>
            <h2>{live.length === 1 ? `Saldo de ${live[0].name}` : "Saldo total"}</h2>
            <p className={`${bills.owed} ${bills.number}`} style={fit(total)}><Counter value={total} /></p>
            {closing ? <p>A empresa está sendo encerrada, então não dá para pôr saldo. O suporte devolve o que sobrar.</p>
              : !pre ? <p>Hoje você paga por fatura. Missões novas não usam este saldo.</p>
              : !live.length ? <p>Cadastre uma unidade para adicionar saldo.</p>
                : empty.length ? <p className={bills.late}>{live.length === 1 ? "Sem saldo para publicar" : `${plural(empty.length, "unidade", "unidades")} sem saldo`}</p>
                  : <p>{live.length === 1 ? "Pronto para publicar." : `Dividido entre ${live.length} unidades.`}</p>}
          </div>
          <BrandMark state={total > 0 ? "join" : "empty"} />
          <div className={bills.acts}>
            {closing ? can(settings, "conta") && <Button as={Link} href="/empresa/conta">Ver o encerramento</Button>
              : !pre ? <Button as={Link} href="/empresa/conta?aba=cobranca">Mudar como você paga</Button>
              : live.length ? <Button onClick={() => setAdd({ unit: (empty[0] || live[0]).id })}>Adicionar saldo</Button>
                : can(settings, "conta") && <Button as={Link} href="/empresa/conta?aba=unidades">Cadastrar unidade</Button>}
          </div>
        </section>
        <Card title="Por unidade"><Balances rows={rows} onAdd={pre ? (unit) => setAdd({ unit }) : undefined} /></Card>
        <Waiting items={waits} units={settings.unidades} onOpen={(made) => setAdd({ made })} />
      </div>
      <div className={look.screen}>
        <Moves moves={moves} units={settings.unidades} />
        <aside className={look.side}><Faq title="Como funciona" items={FAQ} /></aside>
      </div>
      {add && <TopUpSheet {...add} units={own} company={company} settings={settings} onClose={() => setAdd(null)} />}
    </>
  );
}
