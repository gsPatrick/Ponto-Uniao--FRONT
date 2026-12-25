"use client";
/** Repasses: os Pix da semana. A equipe paga no banco e marca aqui, um a um ou vários de uma vez. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Board, Card, Deck, Dock, Filters, Money, Note, Stack } from "@/components/equipe/Kit/Kit";
import download from "@/lib/download";
import { asMoney, cents, KEY_TYPE, maskKey, PIX, sum } from "@/lib/equipe/say";
import { count, shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import Batch from "./Batch";
import PixSheet from "./PixSheet";

const SHOW = [["enviando", "Falta pagar"], ["falhou", "Devolvidos"], ["pago", "Feitos"], ["todos", "Todos"]];
/** Começar com = + - @ faria a planilha ler o nome como conta. */
const cell = (t) => { const s = /^[=+\-@\t]/.test(t) ? `'${t}` : String(t); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default function Payouts({ v }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("enviando");
  const [open, setOpen] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [batch, setBatch] = useState(null);
  const { todos, falta, feitos, voltaram } = v.semana;
  const list = todos.filter((r) => (show === "todos" || r.situacao === show) && has(v.pessoa(r.pessoa).nome, query));
  const marked = falta.filter((r) => picked.has(r.id));
  const pick = (id) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const row = (r) => { const p = v.pessoa(r.pessoa); return { lead: <Avatar name={p.nome} />, title: p.nome, text: r.motivo || count(r.itens.length), cells: [p.pix ? KEY_TYPE[p.pix.tipo] : "Sem chave", maskKey(p.pix)], value: brl(r.total), state: PIX[r.situacao] }; };
  const save = () => download(`repasses-${v.dia}.csv`, `\ufeff${[["Pessoa", "Tipo de chave", "Chave Pix", "Missões", "Valor", "Situação"], ...list.map((r) => { const p = v.pessoa(r.pessoa); return [p.nome, p.pix ? KEY_TYPE[p.pix.tipo] : "", maskKey(p.pix), r.itens.length, asMoney(r.total), PIX[r.situacao][1]]; })].map((l) => l.map(cell).join(";")).join("\r\n")}`, "text/csv;charset=utf-8");
  return (
    <Board side={
      <Deck>
        <Card dark title="Falta pagar nesta semana"><Money value={sum(falta, "total")} /><p>{falta.length ? `${count(falta.length, "pessoa", "pessoas")}. Repasse de ${shortDate(falta.map((r) => r.dia).sort()[0])}.` : "Ninguém esperando Pix."}</p></Card>
        <Card late title="Andamento"><Stack parts={[{ name: "Feitos", value: sum(feitos, "total"), tone: "b" }, { name: "Falta pagar", value: sum(falta, "total"), tone: "a" }, { name: "Devolvidos", value: sum(voltaram, "total"), tone: "c" }]} /></Card>
        <Card late title="Planilha"><p>{v.semChave.length ? `${count(v.semChave.length, "pessoa está", "pessoas estão")} sem chave Pix. O valor espera a chave.` : "A lista abaixo, para conferir com o banco."}</p><Button variant="quiet" onClick={save}>Baixar planilha</Button></Card>
      </Deck>}>
      <Filters search="Buscar pessoa" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Repasses" items={list} head={["Pessoa", "Tipo de chave", "Chave Pix", "Valor"]} row={row} onOpen={setOpen} reset={query + show} picked={picked} onPick={show === "enviando" ? pick : undefined} canPick={(r) => r.situacao === "enviando"}
        empty={query ? <Blank soft title="Ninguém com esse nome" text="Confira a escrita ou mude o filtro." /> : <Blank title={show === "enviando" ? "Todos os Pix foram feitos" : "Nenhum Pix aqui"} text="Os Pix da próxima semana aparecem no dia do repasse." />} />
      {show === "enviando" && list.length > 1 && !marked.length && <Note>Já pagou vários no banco? Marque as pessoas, ou <button type="button" onClick={() => setPicked(new Set(list.map((r) => r.id)))}>marque todas as {list.length}</button>.</Note>}
      {marked.length > 0 && <Dock title={count(marked.length, "pessoa marcada", "pessoas marcadas")} text={brl(sum(marked, "total"))}><Button onClick={() => setBatch(marked)}>Já fiz estes Pix</Button><Button variant="secondary" onClick={() => setPicked(new Set())}>Limpar</Button></Dock>}
      {open && <PixSheet key={open.id} v={v} id={open.id} queue={falta} onNext={setOpen} onClose={() => setOpen(null)} />}
      {batch && <Batch v={v} list={batch} left={cents(sum(falta, "total"))} onDone={() => setPicked(new Set())} onClose={() => setBatch(null)} />}
    </Board>
  );
}
