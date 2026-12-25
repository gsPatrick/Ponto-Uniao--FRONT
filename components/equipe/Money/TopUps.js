"use client";
/** Recargas: a empresa pede e paga por fora; aqui a equipe diz quanto chegou, e o saldo sobe. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { has } from "@/components/molecules/Search/Search";
import Applied from "@/components/equipe/Kit/Applied";
import Decide from "@/components/equipe/Decide/Decide";
import Table from "@/components/equipe/Table/Table";
import { Board, Card, Cash, Deck, Done, Effect, Facts, Filters, Money, Note } from "@/components/equipe/Kit/Kit";
import { cents, PHASE, sum, toMoney, when } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { confirmTopUp, refuseTopUp } from "@/services/equipe/actions";
import AddBalance from "./AddBalance";
import Proof from "./Proof";

const SHOW = [["fila", "Para conferir"], ["aguardando", "Ainda não pagaram"], ["resolvidas", "Já conferidas"], ["todas", "Todas"]];
const MATCH = { fila: (r) => r.fase === "conferencia", aguardando: (r) => ["aguardando", "vencida"].includes(r.fase), resolvidas: (r) => ["confirmada", "diferente", "recusada", "cancelada"].includes(r.fase), todas: () => true };

export default function TopUps({ v }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("fila");
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const queue = v.filas.recargas;
  const list = v.recargas.filter((r) => MATCH[show](r) && has(`${v.empresa(r.empresa).nome} ${r.unidade} ${r.por}`, query));
  if (show === "fila") list.sort((a, b) => a.informadaEm.localeCompare(b.informadaEm)); else list.sort((a, b) => b.pedidaEm.localeCompare(a.pedidaEm));
  const row = (r) => { const e = v.empresa(r.empresa); return { lead: <Avatar name={e.nome} />, title: e.nome, text: r.unidade === e.nome ? "" : v.unidade(r.empresa, r.unidade), cells: [r.informadaEm ? `Avisou ${when(r.informadaEm).toLowerCase()}` : `Pediu ${when(r.pedidaEm).toLowerCase()}`, r.comprovante ? "Com comprovante" : "Sem comprovante"], value: brl(r.recebido ?? r.valor), state: PHASE[r.fase] }; };
  return (
    <Board side={
      <Deck>
        <Card dark title="Para conferir"><Money value={sum(queue, "valor")} /><p>{queue.length ? `${count(queue.length, "recarga", "recargas")} de empresas que dizem que já pagaram.` : "Nenhuma empresa esperando."}</p></Card>
        <Card late title="Saldo das empresas"><Money value={v.caixa.saldo} /><p>Dinheiro que as empresas já puseram e ainda não usaram.</p></Card>
        <Card title="Pagaram sem pedir?"><p>Ponha o saldo direto na loja, com o valor que chegou na sua conta.</p><Button onClick={() => setAdding(true)}>Adicionar saldo</Button></Card>
      </Deck>}>
      <Filters search="Buscar empresa ou loja" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Recargas" items={list} head={["Empresa", "Quando", "Comprovante", "Valor"]} row={row} onOpen={setOpen} reset={query + show}
        empty={query ? <Blank soft title="Nada com esse nome" text="Confira a escrita ou mude o filtro." /> : <Blank title={show === "fila" ? "Tudo conferido" : "Nenhuma recarga aqui"} text="Quando uma empresa avisar que pagou, ela aparece nesta lista." />} />
      {open && <TopUp v={v} id={open.id} onClose={() => setOpen(null)} />}
      {adding && <AddBalance v={v} onClose={() => setAdding(false)} />}
    </Board>
  );
}

const WAYS = [{ id: "certo", name: "Chegou o valor certo" }, { id: "outro", name: "Chegou outro valor", text: "O saldo sobe só o que chegou." }, { id: "nao", name: "Não chegou", text: "O saldo não muda, e a empresa lê o motivo." }];
function TopUp({ v, id, onClose }) {
  const r = v.recargas.find((x) => x.id === id);
  const [first] = useState(() => ({ r, saldo: v.empresa(r.empresa).unidades.find((u) => u.id === r.unidade)?.saldo || 0 }));
  const [got, setGot] = useState("");
  const [done, setDone] = useState(null);
  const [proof, setProof] = useState(false);
  const e = v.empresa(first.r.empresa), loja = v.unidade(e.id, first.r.unidade), value = first.r.valor;
  const typed = toMoney(got);
  const arrived = (pick) => (pick === "certo" ? value : typed);
  const work = (pick, why) => (pick === "nao" ? refuseTopUp(first.r, e, why) : confirmTopUp(first.r, e, arrived(pick)));
  const effect = (pick) => {
    if (pick === "nao") return <Effect lines={[["Pedido", brl(value), "Recusado"], [`Saldo de ${loja}`, `${brl(first.saldo)}, sem mudança`]]} />;
    if (!(arrived(pick) > 0)) return null;
    const n = arrived(pick), diff = cents(n - value);
    return <Effect lines={[...(diff ? [["A empresa pediu", brl(value)], ["Chegou na sua conta", brl(n)], [diff > 0 ? "A mais" : "A menos", brl(Math.abs(diff))]] : []), [`Saldo de ${loja}`, brl(first.saldo), brl(cents(first.saldo + n))]]} />;
  };
  const waiting = ["conferencia", "aguardando", "vencida"].includes(r.fase) && !done;
  return (
    <Sheet title={done ? "Recarga" : brl(value)} onClose={onClose}>
      {(close) => done ? <Done title={done.nao ? "Recarga recusada" : "Saldo adicionado"} text={done.nao ? `${e.nome} já pode ler o motivo.` : `${brl(done.n)} entraram no saldo de ${e.nome}, ${loja}.`} onClose={close} /> : (
        <>
          <Facts items={[["Empresa", e.nome], ["Loja", loja], ["Pedida em", when(r.pedidaEm)], ["Avisou que pagou", when(r.informadaEm)], ["Quem avisou", r.por], ["Situação", waiting ? "" : PHASE[r.fase][1]], ["Chegou", r.recebido != null && r.recebido !== r.valor ? brl(r.recebido) : ""], ["Conferida em", when(r.conferidaEm)], ["Motivo", r.motivo]]} />
          {r.comprovante ? <Button full variant="quiet" onClick={() => setProof(true)}>Ver o comprovante</Button> : <Note>A empresa não mandou comprovante. Confira pelo extrato da sua conta.</Note>}
          {waiting && !r.informadaEm && <Note>A empresa ainda não avisou que pagou. Confirme só se o dinheiro já estiver na sua conta.</Note>}
          {waiting && <Decide name="confirmTopUp" options={WAYS} hint="A empresa vai ler." need={(p) => p === "nao"} ready={(p) => p !== "outro" || typed > 0} effect={effect}
            extra={(p, asked) => p === "outro" && <Cash label="Quanto chegou" value={got} onChange={setGot} error={asked && !(typed > 0) && "Digite o valor que chegou, como 480,00."} />}
            button={(p) => (p === "nao" ? "Recusar a recarga" : p && arrived(p) > 0 ? `Adicionar ${brl(arrived(p))}` : "Confirmar")} run={work} onDone={(p) => setDone({ nao: p === "nao", n: arrived(p) })} />}
          <Applied version={r.versao} ids={["TOPUP_MIN", "TOPUP_MAX", "TOPUP_DAYS"]} />
          {proof && <Proof r={r} e={e} loja={loja} onClose={() => setProof(false)} />}
        </>
      )}
    </Sheet>
  );
}
