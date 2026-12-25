"use client";
/** Turmas presenciais: criar, ver quem se inscreveu e marcar quem concluiu. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import { Filters } from "@/components/equipe/Kit/Kit";
import Table from "@/components/equipe/Table/Table";
import { classState, classWhen } from "@/lib/equipe/classes";
import useTeam from "@/lib/equipe/useTeam";
import { count } from "@/lib/missions";
import ClassForm from "./ClassForm";
import ClassSheet from "./ClassSheet";
import styles from "./Classes.module.css";

const SHOW = [["aberta", "Abertas"], ["marcar", "Para marcar"], ["feita", "Concluídas"], ["cancelada", "Canceladas"], ["todas", "Todas"]];
export default function Classes() {
  const v = useTeam();
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("aberta");
  const [open, setOpen] = useState("");
  const [making, setMaking] = useState(false);
  const marks = v.filas.turmas.length, now = v.turmas.find((t) => t.id === open);
  const list = v.turmas.filter((t) => (show === "todas" || classState(t).id === show) && has(`${t.name} ${t.place}`, query)).sort((a, b) => (show === "aberta" ? 1 : -1) * (a.date || "").localeCompare(b.date || ""));
  const row = (t) => ({ title: t.name, text: t.place, cells: [classWhen(t), `${t.people.length} de ${count(t.seats, "lugar", "lugares")}`], state: classState(t).tag });
  return (
    <>
      <div className={styles.head}><PageHead title="Cursos" text={marks ? `${count(marks, "turma espera", "turmas esperam")} você marcar quem concluiu.` : "Turmas presenciais, com dia e lugar."} /><Button onClick={() => setMaking(true)}>Criar turma</Button></div>
      <Filters search="Buscar curso ou lugar" query={query} onQuery={setQuery} picks={[{ label: "Mostrar", options: SHOW, value: show, onChange: setShow }]} />
      <Table label="Turmas" items={list} head={["Curso", "Quando", "Inscritos", "Situação"]} row={row} onOpen={(t) => setOpen(t.id)} reset={query + show} empty={query ? <Blank soft title="Nada com essa busca" text="Confira a escrita ou mude o filtro." /> : <Blank title="Nenhuma turma aqui" text="Crie uma turma, e ela aparece em Cursos para quem trabalha." />} />
      {now && <ClassSheet v={v} t={now} onClose={() => setOpen("")} />}
      {making && <ClassForm onClose={() => setMaking(false)} />}
    </>
  );
}
