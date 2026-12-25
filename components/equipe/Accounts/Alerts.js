"use client";
/** Suspeitas: as abertas ficam aqui até alguém decidir, para ninguém ficar travado por esquecimento. A mais antiga vem primeiro. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Blank from "@/components/app/Blank/Blank";
import Problem from "@/components/app/Problem/Problem";
import { has } from "@/components/molecules/Search/Search";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Filters, Note, Part } from "@/components/equipe/Kit/Kit";
import Table from "@/components/equipe/Table/Table";
import useAction from "@/hooks/useAction";
import { sinceText, when } from "@/lib/equipe/say";
import { answerAlert, cancelBookings, teamAct } from "@/services/equipe/actions";
import Bookings, { Leftover, missions } from "./Bookings";

const WAYS = [{ id: "limpar", name: "Limpar a suspeita", text: "Estava tudo certo." }, { id: "confirmar", name: "Confirmar a suspeita", text: "O documento é mesmo falso ou de outra pessoa." }];
const STATE = { aberto: ["wait", "Aberta"], limpo: ["ok", "Limpa"], confirmado: ["bad", "Confirmada"] };
const SHOW = [["aberto", "Abertas"], ["confirmado", "Confirmadas"], ["limpo", "Limpas"], ["todas", "Todas"]];
export default function Alerts({ v }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("aberto");
  const [open, setOpen] = useState(null);
  const list = v.alertas.filter((a) => (show === "todas" || a.situacao === show) && has(a.nome, query));
  const row = (a) => ({ lead: <Avatar name={a.nome} />, title: a.nome, text: a.motivo, cells: [a.doc, a.situacao === "aberto" ? sinceText(a.em, v.agora) : when(a.em)], state: STATE[a.situacao] });
  return (
    <>
      <Filters search="Buscar nome" query={query} onQuery={setQuery} picks={[{ label: "Situação", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Suspeitas" items={list} head={["Pessoa", "Documento", "Desde", "Situação"]} row={row} onOpen={setOpen} reset={query + show} empty={query ? <Blank soft title="Nada com esse nome" text="Confira a escrita ou mude o filtro." /> : <Blank title="Nenhuma suspeita aqui" text="Quando você marcar suspeita em um documento, a conta aparece aqui até você decidir." />} />
      {open && <Alert v={v} a={v.alertas.find((x) => x.id === open.id) || open} onClose={() => setOpen(null)} />}
    </>
  );
}
function Alert({ v, a, onClose }) {
  const [accept, setAccept] = useState(false);
  const [picked, setPicked] = useState([]);
  const [left, setLeft] = useState([]);
  const [done, setDone] = useState("");
  const { run, status, problem, clear } = useAction();
  const others = v.alertas.some((x) => x.id !== a.id && x.conta === a.conta && x.trava && x.situacao !== "limpo");
  const waits = a.situacao === "aberto", booked = v.reservas(a.conta), person = v.pessoa(a.conta);
  const cancel = async () => { let rest = []; if (await run(() => teamAct("cancelBooking", async () => { rest = await cancelBookings(booked.filter((m) => picked.includes(m.id)), person); }))) { setPicked([]); setLeft(rest); } };
  const effect = (w) => (
    <Effect lines={w === "limpar" ? [["Suspeita", STATE[a.situacao][1], "Limpa"], ...(a.trava ? [["Reservas novas", "Travadas", others ? "Travadas por outra suspeita" : "Liberadas"]] : []), [a.doc, accept ? "Aceito" : a.pedido?.troca ? "O anterior volta a valer" : "Precisa mandar de novo"]] : [["Suspeita", "Aberta", "Confirmada"], ...(a.trava ? [["Reservas novas", "Continuam travadas"]] : []), ["Conta", "Continua ativa"]]}>
      <p>{w === "limpar" ? "Missão que você cancelou não volta. A pessoa precisa reservar de novo." : "Desativar a conta é outro passo, em Contas."}</p>
    </Effect>
  );
  return (
    <Sheet title={done ? "Suspeita" : a.nome} onClose={onClose}>
      {(close) => done ? <Done title={done === "limpar" ? "Suspeita limpa" : "Suspeita confirmada"} text={done === "limpar" ? (a.trava && !others ? `${a.nome} já pode reservar.` : "O alerta saiu da conta.") : "Se for o caso, desative a conta em Contas."} onClose={close} /> : (
        <>
          <Facts items={[["Situação", waits ? "" : STATE[a.situacao][1]], ["Documento", a.doc], ["Motivo", a.motivo], ["Marcada em", when(a.em)], ["Há quanto tempo", waits && sinceText(a.em, v.agora)], ["Reservas novas", a.situacao === "limpo" ? "" : a.trava ? "Travadas na conta toda" : "Só as que não pedem o documento"], ["O que você viu", a.nota], ["Resposta", a.resposta]]} />
          {a.situacao !== "limpo" && a.area !== "empresa" && (
            <Part title="Reservas desta pessoa">
              <Bookings list={booked} picked={picked} onPick={(l) => { clear(); setPicked(l); }} />
              <Problem problem={problem} onRetry={cancel} onRefresh={clear} />
              {picked.length > 0 && <Button full variant="secondary" status={status} onClick={cancel}>Cancelar {missions(picked.length)}</Button>}
              {left.length > 0 && <Leftover left={left} onLeft={setLeft} />}
            </Part>
          )}
          {a.situacao !== "limpo" && <Decide name="alert" options={waits ? WAYS : WAYS.slice(0, 1)} label="Motivo" hint="Fica no registro, só para a equipe." button={(w) => WAYS.find((x) => x.id === w)?.name || "Responder"} effect={effect}
            extra={(w) => w === "limpar" && <Checkbox checked={accept} onChange={setAccept}>Aceitar o documento também</Checkbox>} run={(w, why) => answerAlert(a, w === "limpar", accept, why, others)} onDone={setDone} />}
          {!waits && a.situacao === "confirmado" && <Note>Para impedir a entrada na conta, desative em Contas.</Note>}
        </>
      )}
    </Sheet>
  );
}
