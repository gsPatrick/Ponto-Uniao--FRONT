"use client";
/** A chamada: um toque por pessoa, ou todas de uma vez. Nada vale antes de salvar. */
import { useState } from "react";
import { After } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Paged from "@/components/molecules/Paged/Paged";
import Search from "@/components/molecules/Search/Search";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { MARKS, certified } from "@/lib/admin/classes";
import { plural } from "@/lib/company";
import { role } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { has } from "@/lib/search";
import { act } from "@/services/act";
import { markClass } from "@/services/admin/cursos";
import styles from "./AdminClasses.module.css";

const OPTIONS = MARKS.map(([id, name]) => ({ id, name })), SIZE = 8;
export default function Roll({ t, onBack, onDone }) {
  const [marks, setMarks] = useState({}), [query, setQuery] = useState(""), { run, status, problem } = useAction();
  const now = (p) => marks[p.conta] ?? p.stage, none = t.people.filter((p) => now(p) === "inscrita"), changed = Object.fromEntries(t.people.filter((p) => now(p) !== p.stage).map((p) => [p.conta, now(p)])), n = Object.keys(changed).length;
  const set = (p, id) => setMarks({ ...marks, [p.conta]: id === now(p) ? "inscrita" : id }), all = () => setMarks({ ...marks, ...Object.fromEntries(none.map((p) => [p.conta, "concluiu"])) });
  const { on, off } = certified(t.people, changed), job = role(t.curso)?.name, list = query.trim() ? t.people.filter((p) => has(p.name, query)) : t.people;
  const save = async () => { if (n && await run(() => act("markClass", markClass, t.id, changed))) { notify("Presença salva."); onDone(); } };
  const after = [on > 0 && `${on === 1 ? "1 pessoa recebe" : `${on} pessoas recebem`} o aviso de curso concluído${job ? ` e já pode${on === 1 ? "" : "m"} fazer missões de ${job}` : ""}.`, off > 0 && `${off === 1 ? "1 pessoa perde" : `${off} pessoas perdem`} o que esta turma liberou e recebe${off === 1 ? "" : "m"} um aviso.`, "“Só veio” e “Faltou” não mandam aviso.", none.length > 0 && `${plural(none.length, "pessoa continua", "pessoas continuam")} sem marca, e a turma segue na lista de marcar.`, "Dá para mudar depois."];
  return (
    <form className={styles.roll} onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p>Toque no que aconteceu com cada pessoa. Para tirar a marca, toque nela de novo.</p>
      {none.length > 1 && <Button type="button" variant="secondary" full onClick={all}>{none.length === t.people.length ? "Todas concluíram" : `As outras ${none.length} concluíram`}</Button>}
      {t.people.length > SIZE && <Search label="Buscar pelo nome" value={query} onChange={setQuery} />}
      <Paged items={list} size={SIZE} label="Páginas da chamada" reset={query}>{(slice) => <ul className={styles.people}>{slice.map((p) => <li key={p.conta}><strong>{p.name}</strong><Segmented label={`Presença de ${p.name}`} options={OPTIONS} value={now(p)} onChange={(id) => set(p, id)} /></li>)}</ul>}</Paged>
      {!list.length && <p>Ninguém com esse nome na turma.</p>}
      {n > 0 && <After items={after} />}
      <Problem problem={problem} onRetry={save} />
      <div className={styles.end}><Button full type="submit" status={status} disabled={!n} className={n ? "" : styles.off}>{n ? `Salvar ${plural(n, "marca", "marcas")}` : "Salvar"}</Button><Button full type="button" variant="secondary" onClick={onBack}>Voltar</Button></div>
    </form>
  );
}
