"use client";
/** Cadastros: ver os documentos e responder. Ninguém reserva ou publica antes disso. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Filters } from "@/components/equipe/Kit/Kit";
import { SIGNUP, when } from "@/lib/equipe/say";
import useTeam from "@/lib/equipe/useTeam";
import { count } from "@/lib/missions";
import SignupSheet from "./SignupSheet";

const AREA = { autonomo: "Autônomo", empresa: "Empresa" };
const AREAS = [["todos", "Todo tipo"], ["autonomo", "Só pessoas"], ["empresa", "Só empresas"]];
const SHOW = [["analise", "Para analisar"], ["corrigir", "Esperando correção"], ["aprovado", "Aprovados"], ["recusado", "Recusados"], ["todos", "Todos"]];
export default function Signups() {
  const v = useTeam();
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("todos");
  const [show, setShow] = useState("analise");
  const [open, setOpen] = useState(null);
  const n = v.filas.cadastros.length;
  const list = v.cadastros.filter((c) => (area === "todos" || c.area === area) && (show === "todos" || c.situacao === show) && has(`${c.nome} ${c.email}`, query)).sort((a, b) => a.enviadoEm.localeCompare(b.enviadoEm));
  const row = (c) => ({ lead: <Avatar name={c.nome} />, title: c.nome, text: c.revisao ? "Pediu para você olhar de novo" : c.cidade, cells: [AREA[c.area], `Enviou ${when(c.enviadoEm).toLowerCase()}`], state: SIGNUP[c.situacao] });
  return (
    <>
      <PageHead title="Cadastros" text={n ? `${count(n, "cadastro espera", "cadastros esperam")} a sua resposta. O mais antigo vem primeiro.` : "Nenhum cadastro esperando."} />
      <Filters search="Buscar nome ou e-mail" query={query} onQuery={setQuery} picks={[{ label: "Tipo de conta", options: AREAS, value: area, onChange: setArea }, { label: "Situação", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Cadastros" items={list} head={["Nome", "Conta", "Enviado", "Situação"]} row={row} onOpen={setOpen} reset={query + area + show} empty={query ? <Blank soft title="Nada com essa busca" text="Confira a escrita ou mude o filtro." /> : <Blank title={show === "analise" ? "Tudo respondido" : "Nenhum cadastro aqui"} text="Quando alguém terminar o cadastro, ele aparece nesta lista." />} />
      {open && <SignupSheet key={open.id} c={v.cadastros.find((c) => c.id === open.id)} next={v.filas.cadastros.find((c) => c.id !== open.id)} onNext={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
