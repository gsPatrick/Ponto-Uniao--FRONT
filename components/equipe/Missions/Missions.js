"use client";
/** Missões: todas as das empresas e os casos em que a pessoa e a loja não concordam. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Filters, Tabs, useTab } from "@/components/equipe/Kit/Kit";
import { missionMoney, missionState, missionWhen, when } from "@/lib/equipe/say";
import { jobName } from "@/lib/equipe/samples";
import useTeam from "@/lib/equipe/useTeam";
import { count, hoursUntil } from "@/lib/missions";
import { brl } from "@/lib/themes";
import Dispute from "./Dispute";
import MissionSheet from "./MissionSheet";

const KINDS = ["horas", "negada", "suspensao"];
const SHOW = [["todas", "Todas"], ["vem", "Ainda vão acontecer"], ["foi", "Já aconteceram"], ["falta", "Com falta"], ["canceladas", "Canceladas"]];
const MATCH = { todas: () => true, vem: (m) => !m.cancelada && hoursUntil(m) > 0, foi: (m) => !m.cancelada && hoursUntil(m) <= 0, falta: (m) => m.pessoas.some((p) => p.status === "falta"), canceladas: (m) => m.cancelada };
export default function Missions() {
  const v = useTeam();
  const of = (tipo) => v.filas.disputas.filter((d) => d.tipo === tipo).length;
  const tabs = [{ id: "todas", name: "Todas" }, { id: "horas", name: "Horas em disputa", count: of("horas") }, { id: "negada", name: "Entradas negadas", count: of("negada") }, { id: "suspensao", name: "Suspensões", count: of("suspensao") }];
  const at = useTab(tabs);
  return <><PageHead title="Missões" /><Tabs tabs={tabs} at={at} label="Partes das missões" />{KINDS.includes(at) ? <Cases key={at} v={v} tipo={at} /> : <All v={v} />}</>;
}
function All({ v }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("todas");
  const [open, setOpen] = useState(null);
  const list = v.missoes.filter((m) => MATCH[show](m) && has(`${jobName(m.role)} ${v.empresa(m.empresa).nome} ${v.unidade(m.empresa, m.unidade)} ${m.pessoas.map((p) => p.nome || v.pessoa(p.id).nome).join(" ")}`, query))
    .sort((a, b) => { const [x, y] = [hoursUntil(a), hoursUntil(b)]; return x > 0 && y > 0 ? x - y : y - x; });
  const row = (m) => ({ title: jobName(m.role), text: `${v.empresa(m.empresa).nome}, ${v.unidade(m.empresa, m.unidade)}`, cells: [missionWhen(m), `${m.pessoas.length} de ${count(m.seats, "lugar", "lugares")}`], value: brl(missionMoney(m).cost), state: missionState(m) });
  return (
    <>
      <Filters search="Buscar missão ou pessoa" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Missões" items={list} head={["Missão", "Quando", "Pessoas", "Custo da empresa"]} row={row} onOpen={setOpen} reset={query + show} empty={query ? <Blank soft title="Nada com essa busca" text="Confira a escrita ou mude o filtro." /> : <Blank title="Nenhuma missão aqui" text="Quando uma empresa publicar, a missão aparece nesta lista." />} />
      {open && <MissionSheet v={v} m={open} onClose={() => setOpen(null)} />}
    </>
  );
}
const TEXT = { horas: ["Ninguém discordando das horas", "Quando a pessoa e a loja disserem horas diferentes, você decide aqui."], negada: ["Nenhuma entrada negada", "Quando a loja não deixar alguém entrar, o caso aparece aqui."], suspensao: ["Nenhuma suspensão contestada", "Quando alguém justificar uma falta, você decide aqui."] };
function Cases({ v, tipo }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("abertas");
  const [open, setOpen] = useState(null);
  const list = v.disputas.filter((d) => d.tipo === tipo && (show === "todas" || (show === "abertas") === !d.decisao) && has(`${v.pessoa(d.pessoa).nome} ${v.empresa(d.missao.empresa).nome}`, query)).sort((a, b) => a.em.localeCompare(b.em));
  const row = (d) => { const p = v.pessoa(d.pessoa); return { lead: <Avatar name={p.nome} />, title: p.nome, text: v.empresa(d.missao.empresa).nome, cells: [`${jobName(d.missao.role)}, ${missionWhen(d.missao).toLowerCase()}`, `Desde ${when(d.em).toLowerCase()}`], value: d.tipo === "horas" ? brl(d.pediu.hours * d.missao.rate) : "", state: d.decisao ? ["ok", d.decisao.certa ? "Pessoa certa" : "Loja certa"] : ["wait", "Para decidir"] }; };
  return (
    <>
      <Filters search="Buscar pessoa ou empresa" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: [["abertas", "Para decidir"], ["decididas", "Decididas"], ["todas", "Todas"]], value: show, onChange: setShow }]} />
      <Table label="Casos" items={list} head={["Pessoa", "Missão", "Chegou", "Situação"]} row={row} onOpen={setOpen} reset={query + show} empty={query ? <Blank soft title="Nada com esse nome" text="Confira a escrita ou mude o filtro." /> : <Blank title={TEXT[tipo][0]} text={TEXT[tipo][1]} />} />
      {open && <Dispute v={v} d={open} onClose={() => setOpen(null)} />}
    </>
  );
}
