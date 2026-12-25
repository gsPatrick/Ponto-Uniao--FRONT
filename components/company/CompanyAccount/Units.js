"use client";
/** Unidades: endereço pelo CEP e por onde a pessoa entra. */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import Search, { has } from "@/components/molecules/Search/Search";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Blank from "@/components/app/Blank/Blank";
import CompanyTeam from "@/components/company/CompanyTeam/CompanyTeam";
import { Empty } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import useCheck from "@/hooks/useCheck";
import { askText } from "@/components/company/NoAccess/NoAccess";
import { byUnit, can, monthCost, unitsOf } from "@/lib/company";
import { dayShort, isOver, role, time } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { isCep, maskCep } from "@/lib/validate";
import { act } from "@/services/act";
import { removeUnit, saveUnit, unitStop } from "@/services/company";
import { findCep } from "@/services/onboarding";
import styles from "./Panels.module.css";

const FEW = 3;
const PAGE = 11; // com o cartão de adicionar, fecha a grade
const MANY = 6; // a partir daqui aparece a busca
const BLANK = { id: "", nome: "", cep: "", endereco: "", chegada: "" };

/** stop: o que impede de remover, em uma frase. */
function UnitSheet({ unit, taken, stop, onClose }) {
  const { run, status: sending, problem, clear } = useAction();
  const [d, setD] = useState(unit);
  const [tried, setTried] = useState(false);
  const [sure, setSure] = useState(false);
  const set = (k) => (e) => { const { value } = e.target; clear(); setD((x) => ({ ...x, [k]: k === "cep" ? maskCep(value) : value })); };
  const changed = isCep(d.cep) && d.cep !== unit.cep;
  const { status, error, data } = useCheck(d.cep, changed, findCep);
  const filled = useRef("");
  useEffect(() => {
    if (!data) return;
    const next = `${data.rua ? `${data.rua}, ` : ""}${[data.bairro, data.cidade, data.uf].filter(Boolean).join(", ")}`;
    // Só completa o que está vazio ou veio da busca; nunca apaga o que a pessoa escreveu depois.
    setD((x) => (!x.endereco || x.endereco === filled.current || x.endereco === unit.endereco ? { ...x, endereco: next } : x));
    filled.current = next;
  }, [data, unit.endereco]);
  const nome = d.nome.trim();
  const same = taken.includes(nome.toLowerCase());
  const okName = nome.length > 1 && !same;
  const okCep = !d.cep || (isCep(d.cep) && !["busy", "error"].includes(status));
  const okPlace = d.endereco.trim().length > 7;
  const again = problem?.code === "nome-repetido";
  const bad = (ok) => (tried && !ok ? "error" : "idle");
  return (
    <Sheet title={unit.id ? "Editar unidade" : "Nova unidade"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (!okName || !okCep || !okPlace) return;
          if (!(await run(() => act("saveUnit", saveUnit, { ...d, nome, endereco: d.endereco.trim(), chegada: d.chegada.trim() })))) return;
          notify("Unidade salva.");
          close();
        }}>
          <TextField label="Nome da unidade" value={d.nome} onChange={set("nome")} maxLength={24} placeholder="Centro" state={again ? "error" : bad(okName)} error={same || again ? "Já existe uma unidade com este nome." : "Escreva o nome da unidade."} />
          <TextField label="CEP" value={d.cep} onChange={set("cep")} maxLength={9} inputMode="numeric" placeholder="00000-000" hint={status === "busy" ? "Buscando endereço..." : "O endereço aparece sozinho."}
            state={status === "error" ? "error" : status === "busy" || (status === "ok" && data) ? status : bad(okCep)} error={error || "O CEP tem 8 números."} />
          <TextField label="Endereço completo" value={d.endereco} onChange={set("endereco")} maxLength={140} hint="Confira e inclua o número." state={bad(okPlace)} error="Escreva a rua, o número e o bairro." />
          <TextField label="Como chegar" value={d.chegada} onChange={set("chegada")} maxLength={140} placeholder="Entrada de serviço, pela lateral" hint="Por onde entrar e quem procurar." />
          <Problem problem={again ? null : problem} onRefresh={close} />
          <Button full type="submit" status={sending}>Salvar</Button>
          {unit.id && (stop
            ? <p className={styles.note}>{stop}</p>
            : <button type="button" className={styles.remove} onClick={async () => { if (!sure) return setSure(true); if (!(await run(() => act("removeUnit", removeUnit, unit.id)))) return; notify("Unidade removida."); close(); }}>{sure ? "Confirmar remoção" : "Remover unidade"}</button>)}
        </form>
      )}
    </Sheet>
  );
}

export default function Units({ data, list, settings }) {
  const { unidades, gestores } = settings;
  const mine = can(settings, "conta");
  const money = can(settings, "dinheiro");
  // Quem cuida de uma unidade só vê a dela.
  const seen = unitsOf(settings);
  const [edit, setEdit] = useState(null);
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState(null);
  const open = (u) => list.filter((m) => m.unitId === u.id && !isOver(m)).length;
  const soon = (u) => list.filter((m) => m.unitId === u.id && !isOver(m)).slice(0, FEW);
  const mission = team && list.find((m) => m.id === team);
  const found = seen.filter((u) => has(`${u.nome} ${u.endereco}`, query));
  if (!seen.length && !mine) return <Blank title="Nenhuma unidade para você ainda." text={`Quando houver um endereço, ele aparece aqui. ${askText(settings, "conta")}`} />;
  if (!unidades.length) return (
    <>
      <Blank title="Onde as pessoas vão trabalhar?" text="Cadastre o primeiro endereço. Quem reserva uma missão recebe o lugar e por onde entrar."><Button onClick={() => setEdit(BLANK)}>Adicionar unidade</Button></Blank>
      {edit && <UnitSheet unit={edit} taken={[]} onClose={() => setEdit(null)} />}
    </>
  );
  return (
    <>
      {seen.length > MANY && <Search label="Buscar unidade" value={query} onChange={setQuery} />}
      <Paged items={found} size={PAGE} label="Páginas de unidades" reset={query}>{(part) => <ul className={styles.cards}>
        {byUnit(list, part, data.day).map((u) => {
          const spent = monthCost(list.filter((m) => m.unitId === u.id), data.day);
          const care = gestores.filter((g) => g.unidade === u.id);
          return (
            <li key={u.id} className={styles.card}>
              <div className={styles.name}><span className={styles.icon}><Icon name="pin" size={24} /></span><h2>{u.nome}</h2>{mine && <button type="button" onClick={() => setEdit(unidades.find((x) => x.id === u.id))}>Editar<span className="sr-only">, {u.nome}</span></button>}</div>
              <div className={styles.where}>
                <p>{u.endereco}</p>
                {u.chegada ? <p className={styles.soft}>{u.chegada}</p> : mine ? <button type="button" onClick={() => setEdit(unidades.find((x) => x.id === u.id))}>Explicar como chegar</button> : <p className={styles.soft}>Sem instrução de chegada.</p>}
              </div>
              <div>
                <p className={styles.line}><strong>Próximos 7 dias</strong><b>{u.seats ? `${u.taken} de ${u.seats} lugares` : "Sem missão"}</b></p>
                <span className={styles.track} style={{ "--a": u.seats ? u.taken / u.seats : 0 }} aria-hidden="true"><i /><b /></span>
              </div>
              <dl className={styles.facts}>
                <div><dt>Missões abertas</dt><dd>{open(u)}</dd></div>
                {money && <div><dt>Gasto no mês</dt><dd>{brl(spent.done)}</dd></div>}
                <div><dt>Quem cuida</dt><dd>{!care.length ? "Todos os gestores" : care.length > FEW ? `${care.length} gestores` : care.map((g) => g.nome.split(" ")[0]).join(", ")}</dd></div>
              </dl>
              <div className={styles.next}>
                <h3>Próximas missões</h3>
                {soon(u).length ? <ul>{soon(u).map((m) => <li key={m.id}><button type="button" onClick={() => setTeam(m.id)}><span><strong>{role(m.role).name}</strong>{dayShort(m.date)}, {time(m)}</span><b>{m.people.length} de {m.seats}</b></button></li>)}</ul> : <p className={styles.soft}>Nenhuma missão marcada.</p>}
              </div>
              <a className={styles.map} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(u.endereco)}`} target="_blank" rel="noopener">Ver no mapa<span className="sr-only">, {u.nome} (abre em outra aba)</span></a>
            </li>
          );
        })}
        {!query && mine && <li><button type="button" className={styles.new} onClick={() => setEdit(BLANK)}><Icon name="plus" size={40} /><strong>Adicionar unidade</strong><span>O endereço vem pelo CEP.</span></button></li>}
      </ul>}</Paged>
      {!found.length && <Empty action={<button type="button" className={styles.link} onClick={() => setQuery("")}>Limpar busca</button>}>Nenhuma unidade com “{query.trim()}”.</Empty>}
      <p className={styles.note}>O endereço e a chegada aparecem para quem reservar uma missão.{!mine && ` Quer mudar algo? ${askText(settings, "conta")}`}</p>
      {mission && <CompanyTeam mission={mission} onClose={() => setTeam(null)} />}
      {edit && <UnitSheet key={edit.id || "nova"} unit={edit} taken={unidades.filter((u) => u.id !== edit.id).map((u) => u.nome.toLowerCase())} stop={edit.id && unitStop(edit.id, data, settings)?.[1]} onClose={() => setEdit(null)} />}
    </>
  );
}
