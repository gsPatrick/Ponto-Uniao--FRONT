"use client";
/** Saldo de cada unidade, com busca e páginas. Com onAdd, tocar na unidade abre a recarga dela. */
import { useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import { Empty } from "@/components/app/Page/Page";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import Search, { has } from "@/components/molecules/Search/Search";
import { List, part } from "@/components/worker/WorkerEarnings/parts";
import { stamp } from "@/lib/bills";
import { brl } from "@/lib/themes";
import styles from "./CompanyWallet.module.css";

const PAGE = 5;
const MANY = 6; // a partir daqui aparece a busca
const SHOW = [["todas", "Todas"], ["zeradas", "Sem saldo"]];

export default function Balances({ rows, onAdd }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(SHOW[0][0]);
  const empty = rows.filter((r) => r.value <= 0);
  const many = rows.length > MANY;
  // Sem os filtros na tela, eles também não valem.
  const only = many && show === "zeradas" && empty.length > 0;
  const found = (only ? empty : rows).filter((r) => !many || has(r.name, query));
  const note = (r) => (r.gone ? "Unidade removida" : r.value < 0 ? "Falta repor" : r.last ? `Última recarga em ${stamp(r.last).split(",")[0]}` : r.value ? "" : "Sem saldo");
  return (
    <div className={styles.units}>
      {many && <Search inside label="Buscar unidade" value={query} onChange={setQuery} />}
      {many && empty.length > 0 && empty.length < rows.length && <Chips label="Quais unidades" options={SHOW} value={show} onChange={setShow} />}
      {found.length ? (
        <Paged items={found} size={PAGE} label="Páginas de unidades" reset={`${query}${only}`}>{(slice, page) => (
          <List key={page} className={styles.rows}>{slice.map((r) => {
            const Tag = onAdd && !r.gone ? "button" : "div";
            return (
              <li key={r.id}><Tag {...(Tag === "button" && { type: "button", onClick: () => onAdd(r.id) })}>
                <span className={part.art}><Icon name="pin" size={24} /></span>
                <span className={part.name}><strong>{r.name}</strong>{note(r)}</span>
                <b className={r.value < 0 || (!r.value && r.last) ? styles.zero : ""}>{brl(r.value)}</b>
                {Tag === "button" && <><Icon name="plus" size={20} /><span className="sr-only">Adicionar saldo</span></>}
              </Tag></li>
            );
          })}</List>
        )}</Paged>
      ) : rows.length ? <Empty action={<button type="button" className={styles.link} onClick={() => { setQuery(""); setShow(SHOW[0][0]); }}>Limpar busca</button>}>Nenhuma unidade com “{query.trim()}”.</Empty>
        : <p className={styles.soft}>Nenhuma unidade cadastrada ainda.</p>}
    </div>
  );
}
