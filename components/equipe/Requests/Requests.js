"use client";
/** Pedidos: suporte, dados pessoais, documentos, carteira de trabalho e valores contestados, em uma fila só. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Filters } from "@/components/equipe/Kit/Kit";
import { talkOf } from "@/components/app/Support/tickets";
import { ASK_STATE, ASKS, when } from "@/lib/equipe/say";
import useTeam from "@/lib/equipe/useTeam";
import { count } from "@/lib/missions";
import Request from "./Request";

const TYPES = [["todos", "Todo tipo"], ...Object.entries(ASKS)];
const SHOW = [["abertos", "Abertos"], ["respondido", "Respondidos"], ["encerrado", "Encerrados"], ["todos", "Todos"]];
/** Tudo o que foi escrito e o nome dos anexos: mensagem pode ter só o arquivo. */
const line = (p) => talkOf({ ...p, data: p.em }).flatMap((m) => [m.texto, ...(m.anexos || []).map((a) => a.nome)]).join(" ");
const waits = (p) => ["enviado", "atendimento"].includes(p.situacao);
export default function Requests() {
  const v = useTeam();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("todos");
  const [show, setShow] = useState("abertos");
  const [open, setOpen] = useState(null);
  const n = v.filas.pedidos.length;
  const list = v.pedidos.filter((p) => (type === "todos" || p.tipo === type) && (show === "todos" || (show === "abertos" ? waits(p) : p.situacao === show)) && has(`${v.conta(p).nome} ${p.assunto} ${line(p)}`, query)).sort((a, b) => a.em.localeCompare(b.em));
  const row = (p) => { const c = v.conta(p); return { lead: <Avatar name={c.nome} />, title: p.assunto, text: p.troca ? `${c.nome}. É uma troca` : c.nome, cells: [ASKS[p.tipo], `Chegou ${when(p.em).toLowerCase()}`], state: ASK_STATE[p.situacao] }; };
  return (
    <>
      <PageHead title="Pedidos" text={n ? `${count(n, "pedido espera", "pedidos esperam")} a sua resposta.` : "Nenhum pedido esperando."} />
      <Filters search="Buscar nome ou assunto" query={query} onQuery={setQuery} picks={[{ label: "Tipo de pedido", options: TYPES, value: type, onChange: setType }, { label: "Situação", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Pedidos" items={list} head={["Pedido", "Tipo", "Chegou", "Situação"]} row={row} onOpen={setOpen} reset={query + type + show} empty={query ? <Blank soft title="Nada com essa busca" text="Confira a escrita ou mude o filtro." /> : <Blank title={show === "abertos" ? "Tudo respondido" : "Nenhum pedido aqui"} text="Pedidos das pessoas e das empresas aparecem nesta lista." />} />
      {open && <Request v={v} first={open} onClose={() => setOpen(null)} />}
    </>
  );
}
