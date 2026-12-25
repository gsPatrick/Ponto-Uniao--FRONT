"use client";
/** Antecipações: quem pediu para receber antes. Cada uma tem prazo, e o mais curto vem primeiro. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Board, Card, Deck, Filters, Money } from "@/components/equipe/Kit/Kit";
import { maskKey, PIX, sum, when } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { ruleText } from "@/lib/equipe/ruleText";
import { useRules } from "@/services/rules";
import PixSheet from "./PixSheet";

const SHOW = [["enviando", "Falta pagar"], ["falhou", "Devolvidas"], ["pago", "Feitas"], ["todas", "Todas"]];
export default function Advances({ v }) {
  const { values } = useRules();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("enviando");
  const [open, setOpen] = useState(null);
  const list = v.antecipacoes.filter((r) => (show === "todas" || r.situacao === show) && has(v.pessoa(r.pessoa).nome, query));
  const late = v.antes.filter((r) => r.prazo.late);
  const row = (r) => { const p = v.pessoa(r.pessoa); return { lead: <Avatar name={p.nome} />, title: p.nome, text: r.motivo || count(r.itens.length), cells: [r.prazo?.text || (r.pagoEm ? `Feita ${when(r.pagoEm).toLowerCase()}` : "Sem prazo"), maskKey(p.pix)], value: brl(r.total), state: r.prazo?.late ? ["bad", "Atrasada"] : PIX[r.situacao] }; };
  return (
    <Board side={
      <Deck>
        <Card dark title="Falta pagar"><Money value={sum(v.antes, "total")} /><p>{v.antes.length ? `${count(v.antes.length, "pessoa pediu", "pessoas pediram")} para receber antes.` : "Ninguém pediu para receber antes."}</p></Card>
        <Card late title="Prazo"><Money value={sum(late, "total")} /><p>{late.length ? `${count(late.length, "Pix passou", "Pix passaram")} da hora prometida. Comece por ${late.length === 1 ? "ele" : "eles"}.` : "Nenhum Pix atrasado."}</p></Card>
        <Card late title="Regra de agora"><p>Taxa de {ruleText("ADVANCE_FEE", values.ADVANCE_FEE)}. O Pix sai em até {ruleText("ADVANCE_DAYS", values.ADVANCE_DAYS)}, até as {values.ADVANCE_UNTIL}h. Quem já pediu continua com a regra do dia do pedido.</p></Card>
      </Deck>}>
      <Filters search="Buscar pessoa" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Antecipações" items={list} head={["Pessoa", "Prazo", "Chave Pix", "Valor"]} row={row} onOpen={setOpen} reset={query + show}
        empty={query ? <Blank soft title="Ninguém com esse nome" text="Confira a escrita ou mude o filtro." /> : <Blank title={show === "enviando" ? "Nenhuma antecipação esperando" : "Nada aqui"} text="Quando alguém pedir para receber antes, o pedido aparece com o prazo." />} />
      {open && <PixSheet key={open.id} v={v} id={open.id} queue={v.antes} onNext={setOpen} onClose={() => setOpen(null)} />}
    </Board>
  );
}
