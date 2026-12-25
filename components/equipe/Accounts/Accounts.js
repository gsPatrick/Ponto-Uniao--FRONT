"use client";
/** Contas: quem usa o Ponto União. Procurar alguém, ver a situação, pôr saldo e desativar com motivo. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Filters, Tabs, useTab } from "@/components/equipe/Kit/Kit";
import { ACCOUNT } from "@/lib/equipe/say";
import useTeam from "@/lib/equipe/useTeam";
import { count } from "@/lib/missions";
import { brl } from "@/lib/themes";
import Account from "./Account";
import Alerts from "./Alerts";

export default function Accounts() {
  const v = useTeam(), tabs = [{ id: "pessoas", name: "Pessoas" }, { id: "empresas", name: "Empresas" }, { id: "suspeitas", name: "Suspeitas", count: v.filas.alertas.length }], at = useTab(tabs);
  return <><PageHead title="Contas" /><Tabs tabs={tabs} at={at} label="Tipo de conta" />{at === "suspeitas" ? <Alerts v={v} /> : <List key={at} v={v} shop={at === "empresas"} />}</>;
}
function List({ v, shop }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("todas");
  const [open, setOpen] = useState(null);
  const options = [["todas", "Todas"], ["ativa", "Ativas"], ["desativada", "Desativadas"], ...(shop ? [["bloqueada", "Bloqueadas"]] : []), shop ? ["baixo", "Sem saldo"] : ["chave", "Sem chave Pix"]];
  const match = (c) => show === "todas" || (show === "baixo" ? c.saldo <= 0 : show === "chave" ? !c.pix : c.situacao === show);
  const list = (shop ? v.empresas : v.pessoas).filter((c) => match(c) && has(`${c.nome} ${c.email} ${c.cnpj || c.cpf} ${c.cidade}`, query)).sort((a, b) => a.nome.localeCompare(b.nome));
  const row = (c) => ({ lead: <Avatar name={c.nome} />, title: c.nome, text: c.email, cells: [c.cidade, shop ? count(c.unidades.length, "loja", "lojas") : count(c.feitas, "missão feita", "missões feitas")], value: brl(shop ? c.saldo : c.receber), state: ACCOUNT[c.situacao] });
  return (
    <>
      <Filters search={shop ? "Buscar empresa ou CNPJ" : "Buscar nome ou e-mail"} query={query} onQuery={setQuery} picks={[{ label: "Situação", options, value: show, onChange: setShow }]} />
      <Table label={shop ? "Empresas" : "Pessoas"} items={list} head={shop ? ["Empresa", "Cidade", "Lojas", "Saldo"] : ["Pessoa", "Cidade", "Missões", "A receber"]} row={row} onOpen={setOpen} reset={query + show} empty={query || show !== "todas" ? <Blank soft title="Nada encontrado" text="Confira a escrita ou mude o filtro." /> : <Blank title={shop ? "Nenhuma empresa ainda" : "Ninguém ainda"} text="Depois de aprovar um cadastro, a conta aparece aqui." />} />
      {open && <Account v={v} shop={shop} id={open.id} onClose={() => setOpen(null)} />}
    </>
  );
}
