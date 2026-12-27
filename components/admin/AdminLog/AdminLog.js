"use client";
/** AdminLog: tudo o que a equipe fez, em frases, do mais novo ao mais antigo. Só para ler. */
import { useMemo, useState } from "react";
import { Blank, Facts, Head, List, Row, Soft, Sum } from "@/components/admin/Kit";
import Select from "@/components/atoms/Select/Select";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import useSettings from "@/hooks/useSettings";
import { GROUPS, PERIODS, deedText, inGroup, logList, peopleOf, sentence, whenText, whoText } from "@/lib/admin/registry";
import { today } from "@/lib/missions";
import { registroNow } from "@/services/admin/registro";
import { ME } from "@/services/admin/store";
import { ago } from "@/lib/admin/queues";
import styles from "./AdminLog.module.css";

const ICON = { dinheiro: "wallet", pedidos: "chat", cadastros: "user", documentos: "doc", contas: "user", suspeitas: "shield", missoes: "list", turmas: "book", comunidade: "team", regras: "filter" };
export default function AdminLog() {
  const all = useAdmin(registroNow), [settings] = useSettings(), f = useFilters({ kinds: GROUPS.map(([id]) => id) }), { kind, query } = f;
  const [who, setWho] = useState(""), [period, setPeriod] = useState("sempre"), [day, setDay] = useState("");
  const me = useMemo(() => ({ id: ME.id, nome: settings.nome }), [settings.nome]), people = useMemo(() => peopleOf(all, me), [all, me]);
  const list = useMemo(() => logList(all, { kind, who, period, day, query }, me), [all, kind, who, period, day, query, me]);
  const one = f.open && all.find((r) => r.id === f.open), clear = () => { setWho(""); setPeriod("sempre"); setDay(""); f.search(""); f.go(f.tab); };
  return (
    <>
      <Head title="Registro" text="Tudo o que a equipe fez, com o dia e a hora. Só para ler." />
      {all.length > 0 && <div className={styles.when}>
        <Select label="Assunto" options={GROUPS.map(([id, name]) => [id, id === "todos" ? "Todos os assuntos" : name])} value={kind} onChange={(k) => f.go(f.tab, k)} />
        {people.length > 1 && <Select label="Quem fez" options={[["", "Toda a equipe"], ...people]} value={who} onChange={setWho} />}
        <Select label="Quando" options={PERIODS} value={period} onChange={(p) => { setPeriod(p); if (p === "dia" && !day) setDay(today()); }} />
        {period === "dia" && <label className={styles.day}><span className="sr-only">Dia</span><input type="date" max={today()} value={day} onChange={(e) => setDay(e.target.value)} /></label>}
      </div>}
      {list.length > 0 && <Sum label="Ações da equipe" value={list.length.toLocaleString("pt-BR")}>A última foi {ago(list[0].em)}</Sum>}
      {list.length || query ? <List label="Registro da equipe" search="Buscar por nome ou ação" items={list} filters={{ ...f, key: `${f.key}|${who}|${period}|${day}` }} row={(r) => <Row key={r.id} icon={ICON[GROUPS.slice(1).find(([id]) => inGroup(r.acao, id))?.[0]] || "check"} name={sentence(r, me)} text={r.nome} when={whenText(r.em)} onOpen={() => f.show(r.id)} />} />
        : all.length ? <Blank action={{ name: "Ver tudo", onClick: clear }}>Nada feito com esses filtros.</Blank> : <Blank>O que você fizer no painel fica guardado aqui, com o dia e a hora.</Blank>}
      {one && <Sheet title={deedText(one)} onClose={() => f.show(null)}><Facts rows={[["Quem fez", whoText(one.quem, me)], ["E-mail", one.quem.email], ["Para quem", one.nome], ["Quando", whenText(one.em)], ["Motivo", one.detalhe?.motivo], ["Assunto", one.detalhe?.assunto], ["De onde", one.ip && `Endereço ${one.ip}`]]} /><Soft>Ninguém da equipe pode mudar nem apagar esta linha.</Soft></Sheet>}
    </>
  );
}
