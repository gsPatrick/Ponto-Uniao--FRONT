"use client";
/** AdminClasses: as turmas presenciais. Criar, ver quem se inscreveu e dizer quem veio, para o certificado sair. */
import { useMemo, useState } from "react";
import Link from "next/link";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { Art, Blank, Filters, Head, List, Seats, Sum, Tile } from "@/components/admin/Kit";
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
/** A etiqueta de cada turma. */
const tagOf = (t) => (t.canceled ? ["Cancelada", "alerta"] : begun(t) ? (unmarked(t) ? [plural(unmarked(t), "pessoa sem marca", "pessoas sem marca"), "alerta"] : ["Feita"]) : leftOf(t) ? [plural(leftOf(t), "lugar livre", "lugares livres")] : ["Lotada", "agora"]);
const SUM = { proximas: ["Próximas turmas", "livro"], marcar: ["Turmas para marcar", "espera"], passadas: ["Turmas passadas", "feito"] };

export default function AdminClasses() {
  const all = useAdmin(cursosNow), f = useFilters({ tabs: ["proximas", "marcar", "passadas"], kinds: KINDS.map(([id]) => id) }), { tab, query } = f, [form, setForm] = useState(null); // null, "nova" ou o id
  const mine = useMemo(() => all.filter((t) => tabOf(t) === tab).sort((a, b) => (tab === "passadas" ? soon(b, a) : soon(a, b))), [all, tab]), kind = tab === "passadas" ? KINDS.find(([id]) => id === f.kind) : KINDS[0];
  const list = mine.filter((t) => kind[2](t) && (!query.trim() || has(`${t.name} ${t.place}`, query))), one = f.open && all.find((t) => t.id === f.open), waits = all.filter((t) => tabOf(t) === "marcar").length;
  const make = <Button onClick={() => setForm("nova")}><Icon name="plus" size={22} />Criar turma</Button>;
  return (
    <>
      <Head title="Turmas presenciais" text="Crie turmas, veja quem se inscreveu e diga quem veio."><Button as={Link} variant="secondary" href="/admin/sistema?topico=cursos"><Icon name="book" size={22} />Aulas do aplicativo</Button>{make}</Head>
      <Filters tabs={[["proximas", "Próximas"], ["marcar", "Marcar", waits], ["passadas", "Passadas"]]} tab={tab} onTab={(t) => f.go(t)} kinds={tab === "passadas" && mine.length ? KINDS.map(([id, name, test]) => [id, name, mine.filter(test).length]) : []} kind={kind[0]} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={SUM[tab][1]} label={SUM[tab][0]} value={list.length.toLocaleString("pt-BR")}>{plural(list.reduce((n, t) => n + t.people.length, 0), "pessoa inscrita", "pessoas inscritas")}{tab === "proximas" && <>, com {plural(list.reduce((n, t) => n + leftOf(t), 0), "lugar livre", "lugares livres")}</>}</Sum>}
      {list.length || query ? (
        <List label="Lista de turmas" search="Buscar por nome ou endereço" items={list} filters={f} tiles row={(t) => { const w = tab === "marcar" && waitOf(t); return (
          <Tile key={t.id} art={t.curso ? <RoleArt role={t.curso} /> : <Art />} quiet={t.canceled || tab === "passadas"} name={t.name} text={freesText(t)} lines={[["calendar", classWhen(t)], ["pin", t.place], w && ["clock", w.text, w.late]].filter(Boolean)} state={tagOf(t)} onOpen={() => f.show(t.id)}><Seats of={t.seats} filled={t.people.length} text={begun(t) || t.canceled ? plural(t.people.length, "pessoa inscrita", "pessoas inscritas") : `${t.people.length} de ${plural(t.seats, "lugar", "lugares")}`} /></Tile>
        ); }} />
      ) : <Blank done={tab === "marcar"}>{NONE[tab]}</Blank>}
      {one && !form && <ClassSheet key={one.id} t={one} onEdit={() => setForm(one.id)} onClose={() => f.show(null)} />}
      {form && <ClassForm old={form === "nova" ? null : one} used={[...new Set(all.map((t) => t.place))].slice(0, 4)} onClose={() => setForm(null)} />}
    </>
  );
}
