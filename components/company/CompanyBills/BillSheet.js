"use client";
/** Uma fatura por dentro: situação, de onde veio cada valor e o que dá para fazer. */
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Problem from "@/components/app/Problem/Problem";
import { Empty } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Search, { has } from "@/components/molecules/Search/Search";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Bars } from "@/components/worker/WorkerEarnings/parts";
import useFeeName from "@/hooks/useFeeName";
import { deadline, fit, group, hoursText, unitName, whoConfirms } from "@/lib/bills";
import { count, dayShort, role, shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./CompanyBills.module.css";

const PAGE = 8;
const VIEWS = [{ id: "unidade", name: "Unidades" }, { id: "funcao", name: "Funções" }, { id: "missao", name: "Missões" }];

export default function BillSheet({ bill: b, settings, flags, problem, onDo, onExport, onClose }) {
  const feeName = useFeeName();
  const [view, setView] = useState(VIEWS[0].id);
  const [query, setQuery] = useState("");
  const name = unitName(settings.unidades);
  const paid = b.state === "paga";
  const items = b.items.filter((i) => has(`${role(i.role).name} ${name(i.unit)}`, query));
  const rows = view === "funcao" ? group(b.items, "role", (id) => role(id).name).map((x) => ({ ...x, art: <RoleArt role={x.id} /> })) : group(b.items, "unit", name);
  return (
    <Sheet title={b.unidade ? `${b.name}, ${name(b.unidade)}` : b.name} onClose={onClose}>
      <div className={styles.total}>
        <p className={styles.sum} style={fit(b.total)}>{brl(b.total)}</p>
        <p>{count(b.missions)}, {hoursText(b.hours)}</p>
        <BrandMark state={paid ? "join" : "empty"} />
      </div>
      <ol className={styles.steps}>
        <li className={styles.did}><strong>Fechou</strong>{shortDate(b.closed)}</li>
        <li className={paid || b.state === "vencida" ? styles.did : ""}><strong>{b.state === "vencida" ? "Venceu" : "Vence"}</strong>{shortDate(b.due)}</li>
        <li className={paid ? styles.did : ""}><strong>{paid ? "Paga" : "Pagar"}</strong>{paid ? `${shortDate(b.paidOn)}, ${b.method}` : b.waiting ? `Esperando ${whoConfirms(b)}` : "Em aberto"}</li>
      </ol>
      {flags.length > 0 && <p className={styles.flag}>{flags.length === 1 ? "Uma cobrança está" : `${flags.length} cobranças estão`} em análise, no valor de {brl(flags.reduce((t, c) => t + c.item.pay, 0))}.</p>}
      <div className={styles.links}>
        <button type="button" onClick={() => onDo({ paper: "fatura" })}><Icon name="doc" />Ver fatura</button>
        {paid ? <button type="button" onClick={() => onDo({ paper: "recibo" })}><Icon name="check" />Comprovante</button> : <button type="button" onClick={onExport}><Icon name="download" />Planilha</button>}
        {paid && <button type="button" onClick={onExport}><Icon name="download" />Planilha</button>}
        {settings.conta !== "desativada" && <button type="button" onClick={() => onDo({ dispute: true })}><Icon name="help" />Contestar</button>}
      </div>

      <Problem problem={problem} onRetry={onExport} />
      <section className={styles.part}>
        <h3>De onde veio</h3>
        <Segmented label="Ver por" options={VIEWS} value={view} onChange={setView} />
        {view !== "missao" ? <Paged key={view} items={rows} size={PAGE} label="Páginas dos valores">{(slice) => <Bars rows={slice} max={rows[0]?.value} />}</Paged> : (
          <div>
            {b.items.length > PAGE && <Search label="Função ou unidade" value={query} onChange={setQuery} />}
            {items.length ? <Paged items={items} size={PAGE} label="Páginas das missões" reset={query}>{(slice, page) => (
              <ul key={page} className={styles.items}>{slice.map((i) => <li key={i.id}><span><strong>{role(i.role).name}</strong>{dayShort(i.date)}, {name(i.unit)}. {i.people ? `${i.people} ${i.people === 1 ? "pessoa" : "pessoas"}, ${hoursText(i.hours)}` : i.text}</span><b>{brl(i.pay)}</b></li>)}</ul>
            )}</Paged> : <Empty action={<button type="button" onClick={() => setQuery("")}>Limpar busca</button>}>Nada encontrado para “{query.trim()}”.</Empty>}
          </div>
        )}
      </section>
      <section className={styles.part}>
        <h3>Cobrada de</h3>
        <dl className={styles.data}>
          <div><dt>Empresa</dt><dd>{settings.razao || settings.nome}</dd></div>
          {settings.cnpj && <div><dt>CNPJ</dt><dd>{settings.cnpj}</dd></div>}
          {b.taxa > 0 && <div><dt>{b.papel?.nomeDaTaxa ?? feeName}</dt><dd>{brl(b.taxa)}</dd></div>}
          {b.notaFiscal && <div><dt>Nota fiscal</dt><dd>{b.notaFiscal}</dd></div>}
          <div><dt>E-mail</dt><dd>{settings.emailFatura}</dd></div>
          {settings.pedido && <div><dt>Pedido</dt><dd>{settings.pedido}</dd></div>}
        </dl>
      </section>
      {!paid && <div className={styles.foot}><Button full onClick={() => onDo({ pay: true })}>{b.waiting ? "Ver o pagamento" : `Pagar ${brl(b.total)}`}</Button><p>{deadline(b)}</p></div>}
    </Sheet>
  );
}
