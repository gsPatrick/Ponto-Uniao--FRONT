"use client";
/** AdminNotes: notas que alguém achou injustas. Ler os dois lados, ver o que muda na média e decidir. */
import { useMemo, useState } from "react";
import { About, Alert, Blank, Decide, Facts, Filters, Foot, Head, List, MathRows, Part, Person, Row, Sum } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Stars from "@/components/atoms/Stars/Stars";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { oldest, waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { dayShort, sentence } from "@/lib/missions";
import { has } from "@/lib/search";
import { act } from "@/services/act";
import { averages, decideNote, notesNow } from "@/services/admin/atendimento";
import styles from "./AdminNotes.module.css";

const TABS = [["fazer", "Para decidir"], ["feitas", "Decididas"]], NONE = { fazer: "Nenhuma nota contestada. Quando alguém achar uma nota injusta, aparece aqui.", feitas: "As notas que você decidir ficam aqui." };
const OUT = [["fatos", "O que foi escrito não aconteceu"], ["outra", "A nota era de outra pessoa"], ["ofensa", "O comentário ofende"], ["fora", "O comentário não é sobre o trabalho"]], KEEP = [["regras", "A nota segue as regras"], ["prova", "O registro da missão confirma"], ["opiniao", "É a opinião de quem trabalhou junto"]];
const from = (n) => (n.quem === "loja" ? n.loja : n.pessoa), to = (n) => (n.quem === "loja" ? n.pessoa : n.loja), num = (v) => (v === null ? "Sem nota" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1 }));
/** O efeito, antes de confirmar. */
function Effect({ note, out }) {
  const { antes, depois, quantas } = averages(note);
  return <Part title={`A média de ${from(note)}`}><MathRows rows={[[`Hoje, com ${plural(quantas, "nota", "notas")}`, num(antes)], [out ? "Sem esta nota" : "Mantendo a nota", num(out ? depois : antes)]]} /></Part>;
}
function NoteSheet({ note: n, onClose }) {
  const [way, setWay] = useState(""), out = way === "tirar";
  return (
    <Sheet title={way ? (out ? "Retirar a nota" : "Manter a nota") : "Nota contestada"} onClose={onClose}>{(close) => (
      <>
        <Person name={from(n)} foto={n.quem === "loja" ? "" : n.foto} text={`Recebeu a nota de ${to(n)}`} />
        {way ? <Decide key={way} reasons={out ? OUT : KEEP} action={out ? "Retirar a nota" : "Manter a nota"} done={out ? "Nota retirada." : "Nota mantida."} onBack={() => setWay("")} onDone={close} onRun={({ text }) => act("decideNote", decideNote, n.id, out, text)}
          after={out ? ["A nota e o comentário saem, e a média é refeita.", `${from(n)} recebe a resposta com o motivo.`, "Não dá para trazer a nota de volta."] : ["A nota e a média continuam como estão.", `${from(n)} recebe a resposta com o motivo.`, "Não dá para mudar esta decisão."]}><Effect note={n} out={out} /></Decide> : (
          <>
            <About items={[[`O que ${to(n)} escreveu`, <><span className={styles.stars}><Stars n={n.nota.stars} /></span>{n.nota.text ? `“${n.nota.text}”` : "Sem comentário."}</>]]} />
            <Alert title={`O que ${from(n)} contestou`}><p>{sentence(n.motivo)} “{n.texto}”</p></Alert>
            <Facts rows={[["Missão", n.name], ["Loja", n.loja], ["Quem trabalhou", n.pessoa], ["Dia", dayShort(n.date)]]} />
            {n.feito ? <About items={[[n.feito === "retirada" ? "Nota retirada" : "Nota mantida", sentence(n.resposta)]]} /> : <Foot><Button full onClick={() => setWay("manter")}>Manter a nota</Button><Button full variant="secondary" onClick={() => setWay("tirar")}>Retirar a nota</Button></Foot>}
          </>
        )}
      </>
    )}</Sheet>
  );
}
export default function AdminNotes() {
  const all = useAdmin(notesNow), f = useFilters({ tabs: TABS.map(([id]) => id) }), { tab, query } = f, one = f.open && all.find((n) => n.id === f.open);
  const list = useMemo(() => all.filter((n) => !!n.feito === (tab === "feitas") && (!query.trim() || has(`${n.pessoa} ${n.loja} ${n.name}`, query))).sort((a, b) => a.desde.localeCompare(b.desde) * (tab === "feitas" ? -1 : 1)), [all, tab, query]);
  return (
    <>
      <Head title="Notas contestadas" text="Leia os dois lados e decida se a nota fica." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum art={tab === "fazer" ? "estrela" : "feito"} label={tab === "fazer" ? "Notas para decidir" : "Notas decididas"} value={list.length.toLocaleString("pt-BR")}>{tab === "fazer" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Notas contestadas" search="Buscar por pessoa ou loja" items={list} filters={f} row={(n) => { const w = waitOf(n); return <Row key={n.id} name={from(n)} foto={n.quem === "loja" ? "" : n.foto} text={n.motivo} flags={[[`Nota de ${to(n)}`]]} mid={<Stars n={n.nota.stars} />} when={n.feito ? (n.feito === "retirada" ? "Nota retirada" : "Nota mantida") : w.text} late={!n.feito && w.late} onOpen={() => f.show(n.id)} />; }} /> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}
      {one && <NoteSheet key={one.id} note={one} onClose={() => f.show(null)} />}
    </>
  );
}
