"use client";
/** Registro: tudo o que a equipe fez no painel, com quem e quando. Nada some daqui. */
import { useState } from "react";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import Table from "@/components/equipe/Table/Table";
import { Filters } from "@/components/equipe/Kit/Kit";
import { when } from "@/lib/equipe/say";
import useTeam from "@/lib/equipe/useTeam";
import { addDays } from "@/lib/missions";

const DAYS = [["todos", "Qualquer dia"], ["0", "Hoje"], ["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"]];
export default function Log() {
  const v = useTeam();
  const [query, setQuery] = useState("");
  const [act, setAct] = useState("todas");
  const [span, setSpan] = useState("todos");
  const acts = [...new Set(v.registro.map((l) => l.acao))].sort().map((a) => [a, a]);
  const list = v.registro.filter((l) => (act === "todas" || l.acao === act) && (span === "todos" || l.em.slice(0, 10) >= addDays(v.dia, -Number(span))) && has(`${l.acao} ${l.alvo} ${l.detalhe}`, query));
  return (
    <>
      <PageHead title="Registro" text="Tudo o que foi feito no painel, com quem e quando." />
      <Filters search="Buscar nome ou ação" query={query} onQuery={setQuery} picks={[{ label: "Ação", options: [["todas", "Toda ação"], ...acts], value: act, onChange: setAct }, { label: "Período", options: DAYS, value: span, onChange: setSpan }]} />
      <Table label="Registro" items={list} size={20} reset={query + act + span} head={["Ação", "Para quem", "Quem fez", "Quando"]} row={(l) => ({ title: l.acao, text: l.detalhe, cells: [l.alvo, l.quem], value: when(l.em) })}
        empty={v.registro.length ? <Blank soft title="Nada com essa busca" text="Confira a escrita ou mude o filtro." /> : <Blank title="Nada feito ainda" text="Cada recarga, Pix, decisão e troca de regra fica guardada aqui." />} />
    </>
  );
}
