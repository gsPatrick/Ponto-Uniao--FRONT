"use client";
/** AdminClasses: as turmas presenciais. Criar, ver quem se inscreveu e dizer quem veio, para o certificado sair. */
import { useMemo, useState } from "react";
import { Blank, Filters, Head, List, Row } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { begun, classWhen, freesText, leftOf, tabOf, unmarked } from "@/lib/admin/classes";
import { waitOf } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { has } from "@/lib/search";
import { cursosNow } from "@/services/admin/cursos";
import ClassForm from "./ClassForm";
import ClassSheet from "./ClassSheet";

const NONE = { proximas: "Nenhuma turma marcada. Crie a primeira, e ela aparece em Cursos para quem trabalha.", marcar: "Nenhuma turma esperando. Quando uma terminar, diga aqui quem veio.", passadas: "As turmas que terminarem ficam aqui." };
const KINDS = [["todas", "Todas", () => true], ["feitas", "Feitas", (t) => !t.canceled], ["canceladas", "Canceladas", (t) => t.canceled]];
const soon = (a, b) => a.date.localeCompare(b.date) || a.start - b.start;
/** O que precisa de olho em cada turma. */
const flagsOf = (t) => (t.canceled ? [["Cancelada", true]] : begun(t) ? (unmarked(t) ? [[plural(unmarked(t), "pessoa sem marca", "pessoas sem marca"), true]] : []) : leftOf(t) ? [] : [["Lotada", true]]);

export default function AdminClasses() {
  const all = useAdmin(cursosNow), f = useFilters({ tabs: ["proximas", "marcar", "passadas"], kinds: KINDS.map(([id]) => id) }), { tab, query } = f, [form, setForm] = useState(null); // null, "nova" ou o id
  const mine = useMemo(() => all.filter((t) => tabOf(t) === tab).sort((a, b) => (tab === "passadas" ? soon(b, a) : soon(a, b))), [all, tab]), kind = tab === "passadas" ? KINDS.find(([id]) => id === f.kind) : KINDS[0];
  const list = mine.filter((t) => kind[2](t) && (!query.trim() || has(`${t.name} ${t.place}`, query))), one = f.open && all.find((t) => t.id === f.open), waits = all.filter((t) => tabOf(t) === "marcar").length;
  const make = <Button onClick={() => setForm("nova")}><Icon name="plus" size={22} />Criar turma</Button>;
  return (
    <>
      <Head title="Turmas presenciais" text="Crie turmas, veja quem se inscreveu e diga quem veio.">{make}</Head>
      <Filters tabs={[["proximas", "Próximas"], ["marcar", "Marcar", waits], ["passadas", "Passadas"]]} tab={tab} onTab={(t) => f.go(t)} kinds={tab === "passadas" && mine.length ? KINDS.map(([id, name, test]) => [id, name, mine.filter(test).length]) : []} kind={kind[0]} onKind={(k) => f.go(tab, k)} />
      {list.length || query ? (
        <List label="Lista de turmas" search="Buscar por nome ou endereço" items={list} filters={f} row={(t) => { const w = tab === "marcar" && waitOf(t); return (
          <Row key={t.id} icon={t.canceled ? "block" : "book"} name={t.name} text={freesText(t)} flags={flagsOf(t)} mid={begun(t) || t.canceled ? plural(t.people.length, "pessoa inscrita", "pessoas inscritas") : `${t.people.length} de ${plural(t.seats, "lugar", "lugares")}`} when={w ? w.text : classWhen(t)} late={w && w.late} onOpen={() => f.show(t.id)} />
        ); }} />
      ) : <Blank done={tab === "marcar"}>{NONE[tab]}</Blank>}
      {one && !form && <ClassSheet key={one.id} t={one} onEdit={() => setForm(one.id)} onClose={() => f.show(null)} />}
      {form && <ClassForm old={form === "nova" ? null : one} used={[...new Set(all.map((t) => t.place))].slice(0, 4)} onClose={() => setForm(null)} />}
    </>
  );
}
