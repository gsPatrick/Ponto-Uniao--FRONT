"use client";
/** AdminSignups: quem quer entrar. O admin compara os documentos com os dados e responde. */
import { useMemo } from "react";
import { Blank, Filters, Head, List, Row, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { inLine, oldest, waitOf } from "@/lib/admin/queues";
import { has } from "@/lib/search";
import { cadastrosNow, dayOf } from "@/services/admin/cadastros";
import SignupSheet from "./SignupSheet";

const TABS = [["fazer", "Para conferir"], ["corrigir", "Com a pessoa"], ["decididos", "Decididos"]], tabOf = (x) => (!x.feito ? "fazer" : x.feito === "corrigir" ? "corrigir" : "decididos");
const KINDS = [["todos", "Todos", () => true], ["pessoa", "Autônomos", (x) => x.area === "autonomo"], ["empresa", "Empresas", (x) => x.area === "empresa"], ["revisao", "Pediram revisão", (x) => x.revisao]];
const NONE = { fazer: "Nenhum cadastro para conferir. Quando alguém pedir para entrar, aparece aqui.", corrigir: "Ninguém está corrigindo o cadastro agora.", decididos: "Os cadastros que você responder ficam aqui." };
const SUM = { fazer: ["Esperando a sua resposta", "pessoa"], corrigir: ["Corrigindo o cadastro", "espera"], decididos: ["Cadastros respondidos", "feito"] };
const said = (x) => ({ aprovado: "Aprovado", recusado: "Não aprovado", corrigir: "Pediu correção" }[x.feito]);
export default function AdminSignups() {
  const { cadastros, revisoes } = useAdmin(cadastrosNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KINDS.map(([id]) => id) }), { tab, kind, query } = f;
  const every = useMemo(() => [...revisoes, ...cadastros], [cadastros, revisoes]), all = useMemo(() => every.filter((x) => tabOf(x) === tab).sort((a, b) => (tab === "fazer" ? a.desde.localeCompare(b.desde) : (b.decididoEm || "").localeCompare(a.decididoEm || ""))), [every, tab]);
  const list = all.filter((x) => KINDS.find(([id]) => id === kind)[2](x) && has(x.nome, query)), one = f.open && every.find((x) => x.id === f.open);
  return (
    <>
      <Head title="Cadastros" text="Veja se os documentos batem com os dados e responda. A pessoa recebe o aviso na hora." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} kinds={all.length ? KINDS.map(([id, name, test]) => [id, name, all.filter(test).length]) : []} kind={kind} onKind={(k) => f.go(tab, k)} />
      {list.length > 0 && <Sum art={SUM[tab][1]} label={SUM[tab][0]} value={list.length.toLocaleString("pt-BR")}>{tab === "fazer" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Cadastros" items={list} filters={f} row={(x) => { const w = waitOf(x); return <Row key={x.id} name={x.nome} foto={x.foto} badge={x.revisao ? "turn" : x.area === "empresa" ? "store" : "user"} text={inLine(x.area === "empresa" ? "Empresa" : "Autônomo", x.cidade)} flags={[x.revisao && ["Pediu revisão", true], x.feito && x.feito !== "aprovado" && x.motivo && [x.motivo, false]].filter(Boolean)} when={x.feito ? `${said(x)}, ${dayOf(x.decididoEm).toLowerCase()}` : w.text} late={!x.feito && w.late} onOpen={() => f.show(x.id)} />; }} />
        : all.length ? <Blank action={{ name: "Ver todos", onClick: () => f.go(tab) }}>Nenhum cadastro deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}
      {one && <SignupSheet key={one.id} item={one} onClose={() => f.show(null)} />}
    </>
  );
}
